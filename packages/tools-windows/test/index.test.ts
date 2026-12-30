import { mockFS } from "@rnx-kit/tools-filesystem/mocks";
import { deepEqual, equal, match, ok } from "node:assert/strict";
import type { SpawnOptions } from "node:child_process";
import childProcess from "node:child_process";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { describe, it } from "node:test";
import { setImmediate } from "node:timers/promises";
import { getPackageInfo, install, start } from "../src/index.ts";

type CommandResult = { status: number; stdout?: string; stderr?: string };

function mockSpawn(
  t: it.TestContext,
  run: (
    command: string,
    args: string[],
    options: SpawnOptions
  ) => CommandResult | undefined
): void {
  t.mock.method(
    childProcess,
    "spawn",
    (command: string, args: string[], options: SpawnOptions) => {
      equal(options.shell, false);
      const result = run(command, args, options);
      ok(result, `Unexpected ${command} invocation`);
      const child = new EventEmitter();
      const stdout = new EventEmitter();
      const stderr = new EventEmitter();
      queueMicrotask(() => {
        stdout.emit("data", Buffer.from(result.stdout ?? ""));
        stderr.emit("data", Buffer.from(result.stderr ?? ""));
        child.emit("close", result.status);
      });
      return Object.assign(child, { stdout, stderr });
    }
  );
  syncBuiltinESMExports();
  t.after(() => {
    t.mock.restoreAll();
    syncBuiltinESMExports();
  });
}

function mockApp(
  t: it.TestContext,
  {
    name = "Contoso.App-1",
    appId = "App",
    manifest,
  }: {
    name?: string;
    appId?: string;
    manifest?: string;
  },
  ...results: CommandResult[]
): string[][] {
  const files = mockFS({
    "AppxManifest.xml":
      manifest ??
      `<Package>
      <Identity Name="${name}" />
      <Applications><Application Id="${appId}" /></Applications>
    </Package>`,
  });
  t.mock.method(fs, "readFileSync", files.readFileSync);

  const calls: string[][] = [];
  mockSpawn(t, (command, args, options) => {
    equal(command, "powershell");
    ok(args.every((arg) => !arg.includes(name)));
    if (args.includes("-Command")) {
      equal(options.env?.RNX_KIT_PACKAGE_NAME, name);
      match(args.at(-1) ?? "", /\$env:RNX_KIT_PACKAGE_NAME\b/);
    }
    calls.push(args);
    return results.shift();
  });
  return calls;
}

describe("Windows package identifiers", () => {
  for (const name of ["123", "Contoso.App-1".padEnd(50, "a")]) {
    it(`installs a package with a ${name.length}-character name`, async (t) => {
      const family = `${name}_family`;
      mockApp(t, { name }, { status: 0 }, { status: 0, stdout: family });
      deepEqual(getPackageInfo("."), { packageName: name, appId: "App" });
      equal(await install("."), `${family}!App`);
    });
  }

  for (const [name, appId] of [
    ["COM10.Tools", "A"],
    ["Contoso.CON", "Console.Lpt10".padEnd(64, "2")],
  ]) {
    it(`preserves valid identifiers ${name} and ${appId}`, (t) => {
      mockApp(t, { name, appId });
      deepEqual(getPackageInfo("."), { packageName: name, appId });
    });
  }

  for (const name of [
    "",
    "ab",
    "a".repeat(51),
    "-App",
    " App",
    "App ",
    "App Name",
    "App'1",
    "App&quot;1",
    "App\u00e9",
    "App_1",
    "App*",
    "App;",
    "App.",
    "cOn",
    "PRN.App",
    "Aux",
    "Nul.Tools",
    "COM1",
    "lPt9.Tools",
    "Xn--Tools",
    "Contoso.XN--Tools",
  ]) {
    it(`rejects ${JSON.stringify(name)} before starting PowerShell`, async (t) => {
      const calls = mockApp(t, { name });
      equal(getPackageInfo("."), null);
      ok((await install(".")) instanceof Error);
      equal(calls.length, 0);
    });
  }

  for (const appId of [
    "",
    "a".repeat(65),
    " App ",
    "App Name",
    "App-1",
    "App\u00e9",
    "App&quot;1",
    "1App",
    "App.2Tools",
    "App..Tools",
    "App.",
    "CON",
    "App.lPt1.Tools",
  ]) {
    it(`rejects application ID ${JSON.stringify(appId)} before starting PowerShell`, async (t) => {
      const calls = mockApp(t, { appId });
      equal(getPackageInfo("."), null);
      ok((await install(".")) instanceof Error);
      equal(calls.length, 0);
    });
  }

  it("returns no package information for a missing manifest", async (t) => {
    const calls = mockApp(t, {});
    equal(getPackageInfo("missing"), null);
    ok((await install("missing")) instanceof Error);
    equal(calls.length, 0);
  });

  for (const [description, manifest] of [
    [
      "no identity",
      '<Package><Applications><Application Id="App"/></Applications></Package>',
    ],
    ["no application", '<Package><Identity Name="Contoso.Tools"/></Package>'],
    [
      "multiple applications",
      '<Package><Identity Name="Contoso.Tools"/><Applications><Application Id="One"/><Application Id="Two"/></Applications></Package>',
    ],
    [
      "a missing closing tag",
      '<Package><Identity Name="Contoso.Tools"/><Applications><Application Id="App"/></Applications>',
    ],
    [
      "a duplicate attribute",
      '<Package><Identity Name="Contoso.Tools" Name="Other"/><Applications><Application Id="App"/></Applications></Package>',
    ],
  ]) {
    it(`rejects a manifest with ${description}`, async (t) => {
      const calls = mockApp(t, { manifest });
      equal(getPackageInfo("."), null);
      ok((await install(".")) instanceof Error);
      equal(calls.length, 0);
    });
  }
});

describe("install", () => {
  for (const stream of ["stdout", "stderr"]) {
    it(`removes the existing package and retries on "Install failed" in ${stream}`, async (t) => {
      const calls = mockApp(
        t,
        {},
        {
          status: 13,
          [stream]: "Install failed. Please contact your software vendor.",
        },
        { status: 0 },
        { status: 0 },
        { status: 0, stdout: "Contoso.App-1_family" }
      );
      equal(await install("."), "Contoso.App-1_family!App");
      equal(calls.length, 4);
      ok(calls[0].includes("-File"));
      match(calls[1].at(-1) ?? "", /Remove-AppxPackage/);
      deepEqual(calls[2], calls[0]);
      match(calls[3].at(-1) ?? "", /PackageFamilyName/);
    });
  }

  it("does not retry when there is no package to remove", async (t) => {
    const calls = mockApp(
      t,
      {},
      { status: 1, stderr: "Install failed" },
      { status: 1 }
    );
    ok((await install(".")) instanceof Error);
    equal(calls.length, 2);
  });

  it("does not uninstall a second time if the retry fails", async (t) => {
    const failure = { status: 1, stderr: "Install failed" };
    const calls = mockApp(t, {}, failure, { status: 0 }, failure);
    const result = await install(".");
    ok(result instanceof Error);
    equal(result.message, failure.stderr);
    equal(calls.length, 3);
  });

  it("reports certificate setup instead of trying to uninstall", async (t) => {
    const calls = mockApp(
      t,
      {},
      {
        status: 1,
        stdout: "Install the signing certificate",
        stderr: "Install failed",
      }
    );
    const result = await install(".");
    ok(result instanceof Error);
    match(result.message, /signing certificate.*\n.*Add-AppDevPackage\.ps1/);
    equal(calls.length, 1);
  });

  it("preserves installer diagnostics written only to stdout", async (t) => {
    const calls = mockApp(t, {}, { status: 13, stdout: "Missing dependency" });
    const result = await install(".");
    ok(result instanceof Error);
    equal(result.message, "Missing dependency");
    equal(calls.length, 1);
  });

  it("waits for registration without running the installer again", async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const calls = mockApp(
      t,
      { appId: "Contoso.Reader2" },
      { status: 0 },
      { status: 0 },
      { status: 0, stdout: "Contoso.App-1_family\r\n" }
    );
    const result = install(".");
    await setImmediate();
    t.mock.timers.runAll();
    equal(await result, "Contoso.App-1_family!Contoso.Reader2");
    equal(calls.length, 3);
    deepEqual(calls[2], calls[1]);
  });

  it("does not use stdout from a failed package lookup", async (t) => {
    mockApp(
      t,
      {},
      { status: 0 },
      {
        status: 1,
        stdout: "Partial output",
        stderr: "Lookup failed",
      }
    );
    const result = await install(".");
    ok(result instanceof Error);
    equal(result.message, "Lookup failed");
  });

  it("does not build an app identifier from multiple package families", async (t) => {
    mockApp(
      t,
      {},
      { status: 0 },
      {
        status: 0,
        stdout: "Contoso.App-1_first\r\nContoso.App-1_second",
      }
    );
    ok((await install(".")) instanceof Error);
  });
});

describe("start", () => {
  it("passes one AppsFolder target to Explorer and returns its result", async (t) => {
    const id = "Contoso.Tools_family!Contoso.Reader2";
    const result = { status: 1, stdout: "", stderr: "Launch failed" };
    mockSpawn(t, (command, args) => {
      equal(command, "explorer");
      deepEqual(args, [`shell:AppsFolder\\${id}`]);
      return result;
    });
    deepEqual(await start(id), result);
  });
});
