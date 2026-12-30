import * as fs from "node:fs";
import * as path from "node:path";
import { pipeline } from "node:stream/promises";
import { extract as readTar } from "tar-stream";
import { type Entry, openPromise } from "yauzl";

const reservedDevice = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;

function checkPath(name: string): void {
  if (!name || path.win32.isAbsolute(name)) {
    throw new Error(`Invalid artifact path: ${name}`);
  }
  for (const part of name.split("/")) {
    if (
      !part ||
      part === "." ||
      part === ".." ||
      /[\\\p{Cc}]/u.test(part) ||
      (process.platform === "win32" &&
        (/:|[. ]$/.test(part) || reservedDevice.test(part)))
    ) {
      throw new Error(`Invalid artifact path: ${name}`);
    }
  }
}

function checkLink(name: string, target: string): void {
  const parts = target ? target.split("/") : [];
  let parents = 0;
  while (parts[parents] === "..") {
    ++parents;
  }
  if (parents > name.split("/").length - 2) {
    throw new Error(`Invalid artifact path: ${target}`);
  }
  checkPath(parts.slice(parents).join("/"));
}

// Each build produces one APK, tar file, Windows package folder, or Apple app.
function artifactRoot(names: string[]): string {
  const root = names[0]?.split("/", 1)[0];
  if (!root || root.startsWith(".")) {
    throw new Error("Missing build artifact");
  }
  for (const name of names) {
    if (name !== root && !name.startsWith(`${root}/`)) {
      throw new Error("Expected a single build artifact");
    }
  }
  return names[0] === root ? root : `${root}/`;
}

function outputId(stat: fs.BigIntStats): string {
  return `rnx-build:${stat.dev}:${stat.ino}:${stat.birthtimeNs}\n`;
}

async function extractArtifact(
  archive: string,
  root: string,
  write: (dir: string) => Promise<void>
): Promise<string> {
  const parent = path.dirname(archive);
  const name = path.basename(root);
  const destination = path.join(parent, name);
  // Keep ownership metadata outside the signed app bundle.
  const marker = path.join(parent, `.${name}.rnx-build`);
  const staging = fs.mkdtempSync(path.join(parent, ".extract-"));
  const backup = `${staging}.previous`;
  const source = path.join(staging, name);
  try {
    await write(staging);
    const previous = fs.lstatSync(destination, {
      bigint: true,
      throwIfNoEntry: false,
    });
    const metadata = fs.lstatSync(marker, { throwIfNoEntry: false });
    const id = metadata?.isFile() ? fs.readFileSync(marker, "utf8") : "";
    if (
      (metadata && !id.startsWith("rnx-build:")) ||
      (previous && (previous.isSymbolicLink() || id !== outputId(previous)))
    ) {
      throw new Error(`Unexpected build output: ${destination}`);
    }
    const nextMarker = path.join(staging, ".marker");
    fs.writeFileSync(
      nextMarker,
      outputId(fs.lstatSync(source, { bigint: true })),
      { flag: "wx" }
    );
    if (previous) {
      fs.renameSync(destination, backup);
    }
    try {
      fs.renameSync(source, destination);
      fs.renameSync(nextMarker, marker);
    } catch (err) {
      if (!fs.existsSync(source)) {
        fs.renameSync(destination, source);
      }
      if (previous) {
        fs.renameSync(backup, destination);
      }
      throw err;
    }
    if (previous) {
      fs.rmSync(backup, { recursive: true });
    }
    return path.join(parent, root);
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}

function createFile(dir: string, name: string, mode = 0o644) {
  const file = path.join(dir, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  return fs.createWriteStream(file, { flags: "wx", mode: mode & 0o777 });
}

async function scanTar(archive: string, dir?: string): Promise<string> {
  const names: string[] = [];
  const files = new Set<string>();
  const hardLinks = new Map<string, string>();
  const links = new Map<string, string>();
  const tar = readTar();
  tar.on("entry", ({ name, type, linkname, mode }, data, next) => {
    try {
      checkPath(type === "directory" ? name.replace(/\/$/, "") : name);
      names.push(name);
      switch (type) {
        case "file":
          files.add(name);
          if (dir) {
            pipeline(data, createFile(dir, name, mode)).then(
              () => next(),
              next
            );
            return;
          }
          break;
        case "directory":
          if (dir) {
            fs.mkdirSync(path.join(dir, name), { recursive: true });
          }
          break;
        case "link":
          checkPath(linkname);
          hardLinks.set(name, linkname);
          break;
        case "symlink":
          checkLink(name, linkname);
          links.set(name, linkname);
          break;
        default:
          throw new Error(`Unsupported tar entry: ${name}`);
      }
      data.resume();
      next();
    } catch (err) {
      next(err as Error);
    }
  });
  await pipeline(fs.createReadStream(archive), tar);
  const root = artifactRoot(names);

  for (const [name, target] of hardLinks) {
    if (!files.has(target)) {
      throw new Error(`Invalid artifact path: ${target}`);
    }
    if (dir) {
      const file = path.join(dir, name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.linkSync(path.join(dir, target), file);
    }
  }

  // Frameworks can contain relative links. Create them only after all writes.
  if (dir && links.size) {
    for (const name of links.keys()) {
      fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    }
    for (const [name, target] of links) {
      fs.symlinkSync(target, path.join(dir, name));
    }
    const app = fs.realpathSync(path.join(dir, root));
    for (const name of links.keys()) {
      const target = fs.realpathSync(path.join(dir, name));
      if (!target.startsWith(app + path.sep)) {
        throw new Error(`Invalid app link: ${name}`);
      }
    }
  }
  return root;
}

export async function untar(archive: string): Promise<string> {
  const root = await scanTar(archive);
  return extractArtifact(archive, root, async (dir) => {
    await scanTar(archive, dir);
  });
}

export async function unzip(archive: string): Promise<string> {
  const zip = await openPromise(archive, {
    autoClose: false,
    strictFileNames: true,
  });
  try {
    const entries: Entry[] = [];
    for await (const entry of zip.eachEntry()) {
      checkPath(entry.fileName.replace(/\/$/, ""));
      const type = (entry.externalFileAttributes >>> 16) & 0o170000;
      if (type && type !== 0o100000 && type !== 0o040000) {
        throw new Error(`Unsupported zip entry: ${entry.fileName}`);
      }
      entries.push(entry);
    }
    const root = artifactRoot(entries.map((entry) => entry.fileName));
    return await extractArtifact(archive, root, async (dir) => {
      for (const entry of entries) {
        const name = entry.fileName;
        if (name.endsWith("/")) {
          fs.mkdirSync(path.join(dir, name), { recursive: true });
        } else {
          const data = await zip.openReadStreamPromise(entry);
          await pipeline(data, createFile(dir, name));
        }
      }
    });
  } finally {
    zip.close();
  }
}

export const extract = unzip;
