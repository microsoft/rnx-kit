import { load } from "js-yaml";
import { doesNotMatch, equal, notEqual } from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

type Step = { name: string; run?: string };
const template = new URL("../workflows/github.yml", import.meta.url);
const { jobs } = load(readFileSync(template, "utf8")) as {
  jobs: Record<string, { steps: Step[] }>;
};

describe("GitHub workflow", () => {
  it("keeps workflow expressions out of shell scripts", () => {
    for (const { steps } of Object.values(jobs)) {
      for (const { name, run } of steps) {
        if (run) {
          doesNotMatch(run, /\$\{\{/, name);
        }
      }
    }
  });

  it(
    "checks the inputs before setting up each build",
    { skip: process.platform === "win32" },
    () => {
      const defaults = {
        PACKAGE_MANAGER: "yarn",
        ARCHITECTURE: "arm64",
        DEVICE_TYPE: "simulator",
        PROJECT_ROOT: "apps/Test Project",
        SCHEME: "Test Project",
      };
      for (const [name, { steps }] of Object.entries(jobs)) {
        if (!name.startsWith("build-")) {
          continue;
        }
        const validate = (inputs: Partial<typeof defaults>) =>
          spawnSync("bash", ["-eo", "pipefail", "-c", steps[0].run ?? ""], {
            env: { ...process.env, ...defaults, ...inputs },
          }).status;
        equal(validate({}), 0, name);
        equal(validate({ PROJECT_ROOT: "apps/(sample)" }), 0, name);
        notEqual(validate({ PACKAGE_MANAGER: "other" }), 0, name);
        notEqual(validate({ ARCHITECTURE: "other" }), 0, name);
        notEqual(validate({ DEVICE_TYPE: "other" }), 0, name);
        notEqual(validate({ PROJECT_ROOT: "../other" }), 0, name);
        notEqual(validate({ SCHEME: "" }), 0, name);
      }
    }
  );
});
