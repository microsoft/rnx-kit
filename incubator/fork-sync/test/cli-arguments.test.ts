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

// Exercise the real process wrapper, but never require an installed or
// authenticated CLI. Pass the response as data, not as part of the script.
function recordCLI(
  t: TestContext,
  ...responses: (string | { body: string; output?: string } | Error)[]
): string[][] {
  const calls: string[][] = [];
  const spawn = childProcess.spawn;
  t.mock.method(
    childProcess,
    "spawn",
    (file: string, args: string[], options: SpawnOptions) => {
      assert.equal(options.shell, false);
      calls.push([file, ...args]);
      const response = responses.shift() ?? "";
      if (response instanceof Error) {
        return spawn(
          process.execPath,
          [
            "-e",
            "console.error(process.argv[1]); process.exitCode = 1",
            "--",
            response.message,
          ],
          options
        );
      }
      const { body, output = "" } =
        typeof response === "string"
          ? { body: undefined, output: response }
          : response;
      const script = `
        if (process.argv.length > 2) {
          const actual = require("node:fs").readFileSync(0, "utf-8");
          require("node:assert/strict").equal(actual, process.argv[2]);
        }
        console.log(process.argv[1]);
      `;
      return spawn(
        process.execPath,
        ["-e", script, "--", output, ...(body === undefined ? [] : [body])],
        options
      );
    }
  );
  return calls;
}

const promptFile = "my project/notes & review (1) %PATH%.md";
const prompt = `Read and follow the prompt in ${promptFile}`;
const cwd = process.cwd();

test(
  "Windows runs the npm provider entry point with literal arguments",
  {
    skip: process.platform !== "win32",
  },
  async () => {
    const bin = path.resolve("test/__fixtures__/providers/node_modules/.bin");
    const result = await invokeCopilotReadOnly({
      promptFile,
      env: { PATH: bin },
    });
    assert.equal(result.success, true, result.error);
    assert.deepEqual(JSON.parse(result.result).slice(0, 2), ["-p", prompt]);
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
  const body = "first\n\nsecond & third\n";
  const pr = { number: 42, url: `https://github.com/${repo}/pull/42` };
  const calls = recordCLI(
    t,
    JSON.stringify([pr]),
    { body, output: pr.url },
    { body },
    { body: "" }
  );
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
  await closePR({ ...opts, body: "" });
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
  for (const args of calls.slice(1, 4)) {
    assert.deepEqual(args.slice(-4, -2), ["--body-file", "-"]);
  }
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

test("only an empty list means there is no PR", async (t) => {
  const opts = { head: "sync/feature", cwd };
  const url = "https://example.org/org/project/pull/42";
  const invalid = [
    "not JSON",
    "{}",
    "[null]",
    JSON.stringify([{ number: "42", url }]),
    JSON.stringify([{ number: 41, url }]),
    JSON.stringify([{ number: 42, url: "missing" }]),
  ];
  recordCLI(t, "[]", new Error("lookup failed"), ...invalid);
  assert.equal(await findPR(opts), null);
  await assert.rejects(findPR(opts), /lookup failed/);
  for (const _ of invalid) {
    await assert.rejects(findPR(opts), /gh/);
  }
});

test("creation requires a valid pull request URL and ID", async (t) => {
  const opts = {
    cwd,
    head: "sync/feature",
    base: "main",
    title: "test",
    body: "",
  };
  const base = "https://example.org/org/project/pull";
  const invalid = [
    "missing",
    `${base}/0`,
    `${base}/12x`,
    `${base}/9007199254740992`,
  ];
  recordCLI(t, ...invalid);
  for (const _ of invalid) {
    await assert.rejects(createPR(opts), /pull request URL|PR number/);
  }
});

test("a failed body update stops close; an omitted body skips edit", async (t) => {
  const opts = { cwd, number: 42 };
  const calls = recordCLI(t, new Error("edit failed"));
  await assert.rejects(closePR({ ...opts, body: "closing" }), /edit failed/);
  assert.equal(calls.length, 1);
  await closePR(opts);
  assert.deepEqual(calls[1], ["gh", "pr", "close", "42"]);
});
