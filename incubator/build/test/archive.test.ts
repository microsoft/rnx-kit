import { deepEqual, equal, rejects } from "node:assert/strict";
import * as fs from "node:fs";
import { pipeline } from "node:stream/promises";
import { afterEach, describe, it } from "node:test";
import { URL, fileURLToPath } from "node:url";
import { pack } from "tar-stream";
import { extract, untar, unzip } from "../src/archive.ts";

function fixturePath(artifact: string): string {
  const url = new URL(`__fixtures__/${artifact}`, import.meta.url);
  return fileURLToPath(url);
}

function find(
  dir: string,
  prefix = dir.length,
  result: string[] = []
): string[] {
  const root = dir.substring(prefix);
  for (const file of fs.readdirSync(dir, { withFileTypes: true })) {
    result.push(`${root}/${file.name}`);
    if (file.isDirectory()) {
      find(`${dir}/${file.name}`, prefix, result);
    }
  }
  return result;
}

describe("archive", () => {
  const MACOS_ARTIFACT_APP = fixturePath("ReactTestApp.app/");
  const MACOS_ARTIFACT_TAR = fixturePath("macos-artifact.tar");
  const MACOS_ARTIFACT_ZIP = fixturePath("macos-artifact.zip");

  const MACOS_ARTIFACT_APP_LISTING = [
    "/Contents",
    "/Contents/Info.plist",
    "/Contents/MacOS",
    "/Contents/MacOS/ReactTestApp",
    "/Contents/PkgInfo",
    "/Contents/Resources",
    "/Contents/Resources/AccessibilityResources.bundle",
    "/Contents/Resources/AccessibilityResources.bundle/Contents",
    "/Contents/Resources/AccessibilityResources.bundle/Contents/Info.plist",
    "/Contents/Resources/AccessibilityResources.bundle/Contents/Resources",
    "/Contents/Resources/AccessibilityResources.bundle/Contents/Resources/en.lproj",
    "/Contents/Resources/AccessibilityResources.bundle/Contents/Resources/en.lproj/Localizable.strings",
    "/Contents/Resources/Assets.car",
    "/Contents/Resources/Base.lproj",
    "/Contents/Resources/Base.lproj/Main.storyboardc",
    "/Contents/Resources/Base.lproj/Main.storyboardc/Info.plist",
    "/Contents/Resources/Base.lproj/Main.storyboardc/MainMenu.nib",
    "/Contents/Resources/Base.lproj/Main.storyboardc/NSWindowController-B8D-0N-5wS.nib",
    "/Contents/Resources/Base.lproj/Main.storyboardc/XfG-lQ-9wD-view-m2S-Jp-Qdl.nib",
    "/Contents/Resources/app.json",
    "/Contents/Resources/en.lproj",
    "/Contents/Resources/en.lproj/Main.strings",
  ];

  const ZIP_COPY = fixturePath("-artifact.zip");
  const MACOS_ARTIFACTS = [
    MACOS_ARTIFACT_APP,
    MACOS_ARTIFACT_TAR,
    ZIP_COPY,
    fixturePath(".macos-artifact.tar.rnx-build"),
    fixturePath(".ReactTestApp.app.rnx-build"),
    fixturePath(".App.rnx-build"),
  ];

  afterEach(() => {
    for (const file of MACOS_ARTIFACTS) {
      try {
        fs.rmSync(file, { maxRetries: 3, recursive: true });
      } catch (_) {
        // noop
      }
    }
  });

  it("extracts tar/zip archives", async () => {
    equal(await extract(MACOS_ARTIFACT_ZIP), MACOS_ARTIFACT_TAR);
    equal(await untar(MACOS_ARTIFACT_TAR), MACOS_ARTIFACT_APP);
    deepEqual(find(MACOS_ARTIFACT_APP).sort(), MACOS_ARTIFACT_APP_LISTING);
  });

  it("replaces previous outputs beside the archive without merging old files", async () => {
    await extract(MACOS_ARTIFACT_ZIP);
    await untar(MACOS_ARTIFACT_TAR);
    fs.writeFileSync(`${MACOS_ARTIFACT_APP}old`, "previous build");
    equal(await extract(MACOS_ARTIFACT_ZIP), MACOS_ARTIFACT_TAR);
    equal(await untar(MACOS_ARTIFACT_TAR), MACOS_ARTIFACT_APP);
    deepEqual(find(MACOS_ARTIFACT_APP).sort(), MACOS_ARTIFACT_APP_LISTING);
  });

  it("leaves unrelated files at the output path untouched", async () => {
    fs.writeFileSync(MACOS_ARTIFACT_TAR, "existing", { flag: "wx" });
    await rejects(extract(MACOS_ARTIFACT_ZIP), /Unexpected build output/);
    equal(fs.readFileSync(MACOS_ARTIFACT_TAR, "utf8"), "existing");
  });

  it("does not follow a replacement directory link", async () => {
    await extract(MACOS_ARTIFACT_ZIP);
    await untar(MACOS_ARTIFACT_TAR);
    fs.rmSync(MACOS_ARTIFACT_APP, { recursive: true });
    const app = fixturePath("ReactTestApp.app");
    fs.symlinkSync(fixturePath("npm-project"), app, "junction");
    try {
      await rejects(untar(MACOS_ARTIFACT_TAR), /Unexpected build output/);
      equal(fs.lstatSync(app).isSymbolicLink(), true);
    } finally {
      fs.unlinkSync(app);
    }
  });

  it("extracts a ZIP with a leading dash in its filename", async () => {
    fs.copyFileSync(MACOS_ARTIFACT_ZIP, ZIP_COPY);
    equal(await unzip(ZIP_COPY), MACOS_ARTIFACT_TAR);
    equal(await untar(MACOS_ARTIFACT_TAR), MACOS_ARTIFACT_APP);
    deepEqual(find(MACOS_ARTIFACT_APP).sort(), MACOS_ARTIFACT_APP_LISTING);
  });

  it("rejects a ZIP link before writing the entry", async () => {
    const zip = fs.readFileSync(MACOS_ARTIFACT_ZIP);
    const centralDirectory = zip.indexOf("PK\x01\x02");
    // The upper 16 bits of the external attributes store the Unix file mode.
    zip.writeUInt16LE(0o120777, centralDirectory + 40);
    fs.writeFileSync(ZIP_COPY, zip);
    await rejects(unzip(ZIP_COPY), /Unsupported zip entry/);
    equal(fs.existsSync(MACOS_ARTIFACT_TAR), false);
  });

  it("rejects parent components in ZIP paths", async () => {
    const zip = fs.readFileSync(MACOS_ARTIFACT_ZIP);
    zip.write("../", zip.lastIndexOf("macos-artifact.tar"));
    fs.writeFileSync(ZIP_COPY, zip);
    await rejects(unzip(ZIP_COPY));
    equal(fs.existsSync(MACOS_ARTIFACT_TAR), false);
  });

  it("returns the package folder when the ZIP omits directory entries", async () => {
    const zip = fs.readFileSync(MACOS_ARTIFACT_ZIP);
    zip.write("App/Deployment.xml", zip.lastIndexOf("macos-artifact.tar"));
    fs.writeFileSync(ZIP_COPY, zip);
    const app = fixturePath("App/");
    try {
      equal(await unzip(ZIP_COPY), app);
      deepEqual(find(app), ["/Deployment.xml"]);
    } finally {
      fs.rmSync(`${app}Deployment.xml`, { force: true });
      fs.rmdirSync(app);
    }
  });

  for (const type of ["symlink", "link"] as const) {
    it(`rejects an out-of-bundle tar ${type} before extracting files`, async () => {
      const tar = pack();
      tar.entry({ name: "ReactTestApp.app/Info.plist" }, "data");
      tar.entry({
        name: "ReactTestApp.app/Resources",
        type,
        linkname: "../other",
      });
      tar.finalize();
      await pipeline(tar, fs.createWriteStream(MACOS_ARTIFACT_TAR));
      await rejects(untar(MACOS_ARTIFACT_TAR), /Invalid artifact path/);
      equal(fs.existsSync(MACOS_ARTIFACT_APP), false);
    });
  }

  it(
    "preserves app executables and framework links",
    { skip: process.platform === "win32" },
    async () => {
      const tar = pack();
      tar.entry(
        { name: "ReactTestApp.app/Versions/A/App", mode: 0o755 },
        "app"
      );
      tar.entry({
        name: "ReactTestApp.app/Versions/Current",
        type: "symlink",
        linkname: "A",
      });
      tar.entry({
        name: "ReactTestApp.app/App",
        type: "symlink",
        linkname: "Versions/Current/App",
      });
      tar.entry({
        name: "ReactTestApp.app/Libraries/App",
        type: "symlink",
        linkname: "../App",
      });
      tar.entry({
        name: "ReactTestApp.app/Resources/aux.png",
        type: "link",
        linkname: "ReactTestApp.app/Versions/A/App",
      });
      tar.finalize();
      await pipeline(tar, fs.createWriteStream(MACOS_ARTIFACT_TAR));
      const app = await untar(MACOS_ARTIFACT_TAR);
      equal(app, MACOS_ARTIFACT_APP);
      equal(fs.readFileSync(`${app}App`, "utf8"), "app");
      equal(fs.readFileSync(`${app}Libraries/App`, "utf8"), "app");
      equal(fs.readFileSync(`${app}Resources/aux.png`, "utf8"), "app");
      fs.accessSync(`${app}App`, fs.constants.X_OK);
    }
  );
});
