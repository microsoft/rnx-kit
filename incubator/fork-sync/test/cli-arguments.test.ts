// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

import assert from "node:assert/strict";
import childProcess from "node:child_process";
import type { SpawnOptions } from "node:child_process";
import * as path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { invokeClaudeReadOnly } from "../src/modules/claude.ts";
import { invokeCopilotReadOnly } from "../src/modules/copilot.ts";
import { closePR, createPR, findPR, updatePR } from "../src/modules/github.ts";
import { ExecError, spawn } from "../src/modules/proc.ts";

// Exercise the real process wrapper, but never require an installed or
// authenticated CLI. Pass the response as data, not as part of the script.
function recordCLI(t: TestContext, ...responses: string[]): string[][] {
  const calls: string[][] = [];
  const spawn = childProcess.spawn;
  t.mock.method(
    childProcess,
    "spawn",
    (file: string, args: string[], options: SpawnOptions) => {
      assert.equal(options.shell, false);
      calls.push([file, ...args]);
      return spawn(
        process.execPath,
        ["-e", "console.log(process.argv[1])", "--", responses.shift() ?? ""],
        options
      );
    }
  );
  return calls;
}

const promptFile = "my project/notes & review (1) %PATH%.md";
const prompt = `Read and follow the prompt in ${promptFile}`;
const cwd = process.cwd();

const providers = path.resolve("test/__fixtures__/providers");
for (const layout of ["node_modules/.bin", "pnpm", "yarn"]) {
  test(
    `Windows runs the ${layout} provider entry point with literal arguments`,
    { skip: process.platform !== "win32" },
    async () => {
      const result = await invokeCopilotReadOnly({
        promptFile,
        env: { PATH: path.join(providers, layout) },
      });
      assert.equal(result.success, true, result.error);
      assert.deepEqual(JSON.parse(result.result).slice(0, 2), ["-p", prompt]);
    }
  );
}

test(
  "Windows reports a broken first launcher rather than switching providers",
  { skip: process.platform !== "win32" },
  async () => {
    const env = {
      Path: `${path.join(providers, "broken")};${path.join(providers, "pnpm")}`,
    };
    await assert.rejects(spawn("copilot", ["--version"], { env }), {
      name: ExecError.name,
      command: "copilot",
      message: /broken\\copilot\.cmd.*PATH/,
    });
  }
);

test("providers pass prompts and models as single arguments and preserve option order", async (t) => {
  const calls = recordCLI(
    t,
    "ready",
    JSON.stringify({ type: "result", result: "done" })
  );
  const model = "provider/test-model";
  const options = { cwd, promptFile, model, env: { PATH: "" } };
  const copilot = await invokeCopilotReadOnly({
    ...options,
    allowedTools: ["Read", "search"],
    reasoningEffort: "low",
  });
  assert.equal(copilot.result, "ready");
  const claude = await invokeClaudeReadOnly({
    ...options,
    allowedTools: ["Read", "Glob"],
  });
  assert.equal(claude.result, "done");
  assert.deepEqual(calls, [
    [
      "copilot",
      "-p",
      prompt,
      "--allow-tool",
      "read",
      "--allow-tool",
      "search",
      "--silent",
      "--add-dir",
      cwd,
      "--model",
      model,
      "--reasoning-effort",
      "low",
      "--no-ask-user",
      "--no-auto-update",
      "--no-color",
      "--no-custom-instructions",
    ],
    [
      "claude",
      "-p",
      "--output-format",
      "stream-json",
      "--verbose",
      "--model",
      model,
      prompt,
      "--allowedTools",
      "Read,Glob",
    ],
  ]);
});

test("providers reject invalid tool selections before launching", async (t) => {
  const calls = recordCLI(t);
  for (const allowedTools of [
    [],
    ["Write"],
    ["Read,Glob"],
    ["read search"],
    ["--help"],
  ]) {
    for (const invoke of [invokeClaudeReadOnly, invokeCopilotReadOnly]) {
      const result = await invoke({ promptFile, allowedTools });
      assert.equal(result.success, false);
      assert.match(result.error ?? "", /allowedTools/);
    }
  }
  assert.deepEqual(calls, []);
});

test("PR edits and closes require positive integer numbers before any operation", async (t) => {
  const calls = recordCLI(t);
  for (const number of [
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    Number.MAX_SAFE_INTEGER + 1,
    "1" as unknown as number,
  ]) {
    const opts = { number, cwd, title: "test", body: "body" };
    await assert.rejects(updatePR(opts), /PR number/);
    await assert.rejects(closePR(opts), /PR number/);
  }
  assert.deepEqual(calls, []);
});

test("gh receives literal PR metadata and edits before closing", async (t) => {
  const repo = "org/project";
  const head = "sync/feature";
  const title = 'Update "project" & notes %PATH%';
  const body = "first\nsecond";
  const pr = { number: 42, url: `https://github.com/${repo}/pull/42` };
  const calls = recordCLI(t, JSON.stringify([pr]), pr.url);
  const opts = {
    cwd,
    repo,
    head,
    base: "main",
    title,
    body,
    number: pr.number,
  };
  assert.deepEqual(await findPR(opts), pr);
  assert.deepEqual(await createPR(opts), pr);
  await updatePR(opts);
  await closePR(opts);
  assert.deepEqual(
    calls.map((args) => args.slice(0, 3)),
    [
      ["gh", "pr", "list"],
      ["gh", "pr", "create"],
      ["gh", "pr", "edit"],
      ["gh", "pr", "edit"],
      ["gh", "pr", "close"],
    ]
  );
  for (const args of calls) assert.deepEqual(args.slice(-2), ["--repo", repo]);
  assert.deepEqual(calls[1].slice(3, 9), [
    "--head",
    head,
    "--base",
    "main",
    "--title",
    title,
  ]);
  assert.deepEqual(calls[2].slice(3, 6), ["42", "--title", title]);
  assert.deepEqual(calls[4], ["gh", "pr", "close", "42", "--repo", repo]);
});
