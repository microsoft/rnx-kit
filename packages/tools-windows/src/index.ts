import { retry } from "@rnx-kit/tools-shell/async";
import { makeCommand } from "@rnx-kit/tools-shell/command";
import { XMLParser } from "fast-xml-parser";
import * as fs from "node:fs";
import * as path from "node:path";

export type PackageInfo = {
  packageName: string;
  appId: string;
};

const currentShell = process.env.SHELL;

/**
 * Starts the app with specified identifier.
 * @function
 */
export const start = (() => {
  const explorer = makeCommand("explorer");
  return (packageId: string) => explorer("shell:AppsFolder\\" + packageId);
})();

function makePowerShell(
  cwd: string,
  packageName: string
): ReturnType<typeof makeCommand> {
  const ps = makeCommand("powershell", {
    cwd,
    // Windows PowerShell parses everything after -Command as code.
    env: { ...process.env, RNX_KIT_PACKAGE_NAME: packageName },
  });
  return (...args: string[]) =>
    ps("-NoLogo", "-NoProfile", "-NonInteractive", ...args);
}

const reservedDeviceName = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

// https://learn.microsoft.com/windows/apps/desktop/modernize/package-identity-overview#what-is-a-package-string
function isValidPackageName(name: unknown): name is string {
  return (
    typeof name === "string" &&
    /^[A-Za-z0-9.-]{3,50}$/.test(name) &&
    !name.endsWith(".") &&
    !reservedDeviceName.test(name.split(".", 1)[0]) &&
    !/(?:^|\.)xn--/i.test(name) &&
    // Additionally exclude names that look like PowerShell parameters.
    !name.startsWith("-")
  );
}

// Windows SDK AppxManifestTypes.xsd: ST_ApplicationId (ST_AsciiWindowsId).
// https://learn.microsoft.com/uwp/schemas/appxpackage/appxmanifestschema/element-application#attributes
function isValidAppId(appId: unknown): appId is string {
  return (
    typeof appId === "string" &&
    appId.length <= 64 &&
    appId
      .split(".")
      .every(
        (field) =>
          /^[A-Za-z][A-Za-z0-9]*$/.test(field) &&
          !reservedDeviceName.test(field)
      )
  );
}

/**
 * Returns information about the app package at specified path.
 */
export function getPackageInfo(app: string): PackageInfo | null {
  const filename = path.join(app, "AppxManifest.xml");
  let content: string;
  try {
    content = fs.readFileSync(filename, { encoding: "utf-8" });
  } catch (e) {
    if (e instanceof Error && "code" in e && e.code === "ENOENT") {
      return null;
    }
    throw e;
  }

  const xml = new XMLParser({ ignoreAttributes: false, trimValues: false });
  let manifest;
  try {
    manifest = xml.parse(content, true);
  } catch (_) {
    return null;
  }

  const packageName = manifest?.Package?.Identity?.["@_Name"];
  if (!isValidPackageName(packageName)) {
    return null;
  }

  const appId = manifest.Package.Applications?.Application?.["@_Id"];
  if (!isValidAppId(appId)) {
    return null;
  }

  return { packageName, appId };
}

/**
 * Normalizes specified path depending on the shell currently in use.
 *
 * This is useful for ensuring paths are valid in Command Prompt or Bash. One
 * requires `C:\\some\\path`, while the other requires `/c/some/path`.
 *
 * @param p Path to normalize
 * @returns Path that is valid in the current shell.
 */
function normalizePath(p: string): string {
  if (!currentShell) {
    return p;
  }

  const { root } = path.parse(p);
  const m = root.toLowerCase().match(/([a-z]+)/);
  return m ? `/${m[1]}/${p.substring(root.length)}`.replaceAll("\\", "/") : p;
}

/**
 * Installs the app package at specified path, and returns its identifier.
 */
export async function install(
  app: string,
  tryUninstall = true
): Promise<string | Error> {
  const packageInfo = getPackageInfo(app);
  if (!packageInfo) {
    return new Error(
      "Failed to get package name and/or app id from build artifact"
    );
  }

  const { packageName, appId } = packageInfo;
  const pwsh = makePowerShell(app, packageName);

  const { stdout, stderr, status } = await pwsh(
    "-ExecutionPolicy",
    "Bypass",
    "-File",
    ".\\Add-AppDevPackage.ps1",
    "-Force",
    "-SkipLoggingTelemetry"
  );
  if (status !== 0) {
    // Add-AppDevPackage.ps1 writes caught deployment errors to stdout.
    const output = `${stdout}\n${stderr}`;
    if (output.includes("Install the signing certificate")) {
      const script = normalizePath(path.join(app, "Add-AppDevPackage.ps1"));
      return new Error(
        `The signing certificate needs to be installed before installing the app. Please run:\n\tpowershell ${script}`
      );
    } else if (tryUninstall && output.includes("Install failed")) {
      const { status: uninstallStatus } = await pwsh(
        "-Command",
        `
          $packages = @(Get-AppxPackage -Name $env:RNX_KIT_PACKAGE_NAME -ErrorAction Stop)
          if ($packages.Count -ne 1) { exit 1 }
          Remove-AppxPackage -Package $packages[0].PackageFullName -ErrorAction Stop
        `
      );
      if (uninstallStatus === 0) {
        return install(app, false);
      }
    }
    return new Error(stderr || stdout || "Failed to install the app package");
  }

  // Registration can lag behind a successful install.
  const result = await retry(async () => {
    const lookup = await pwsh(
      "-Command",
      "(Get-AppxPackage -Name $env:RNX_KIT_PACKAGE_NAME -ErrorAction Stop).PackageFamilyName"
    );
    if (lookup.status !== 0) {
      return new Error(
        lookup.stderr || "Failed to get the package family name"
      );
    }
    if (/[\r\n]/.test(lookup.stdout)) {
      return new Error(`Found multiple package families for ${packageName}`);
    }
    return lookup.stdout ? `${lookup.stdout}!${appId}` : null;
  }, 3);

  return result ?? new Error("Failed to get the package family name");
}
