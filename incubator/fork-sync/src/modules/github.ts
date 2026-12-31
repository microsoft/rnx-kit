// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

/**
 * GitHub operations via the gh CLI.
 *
 * Provides functions for creating and managing pull requests using the GitHub
 * CLI (`gh`). Uses `--body-file` with temp files to handle multiline markdown
 * safely on Windows (cmd.exe cannot handle multiline strings in arguments).
 *
 * This module provides:
 * - **findPR**: Find an existing open PR by head branch name
 * - **createPR**: Create a new pull request
 * - **updatePR**: Update an existing pull request's title and body
 * - **closePR**: Close an existing pull request (optionally updating its body first)
 *
 * @example
 * ```typescript
 * const existing = await findPR({ head: "fork-sync/nodejs", cwd: "/repo" });
 * if (existing) {
 *   await updatePR({ number: existing.number, title: "...", body: "...", cwd: "/repo" });
 * } else {
 *   const pr = await createPR({ head: "fork-sync/nodejs", base: "main", title: "...", body: "...", cwd: "/repo" });
 *   console.log(pr.url);
 * }
 * ```
 *
 * @module github
 */

import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawn } from "./proc.ts";

// =============================================================================
// Types
// =============================================================================

export interface PRInfo {
  number: number;
  url: string;
}

// =============================================================================
// Temp File Utilities
// =============================================================================

/**
 * Run a callback with a temporary file containing the given content.
 * The file is cleaned up after the callback completes (success or failure).
 */
async function withTempFile<T>(
  content: string,
  fn: (filePath: string) => Promise<T>
): Promise<T> {
  const tmpFile = path.join(
    os.tmpdir(),
    `gh-pr-body-${process.pid}-${Date.now()}.md`
  );
  fs.writeFileSync(tmpFile, content, "utf8");
  try {
    return await fn(tmpFile);
  } finally {
    try {
      fs.unlinkSync(tmpFile);
    } catch {
      // Ignore cleanup errors
    }
  }
}

// =============================================================================
// PR Operations
// =============================================================================

function prNumber(number: number): string {
  if (!Number.isSafeInteger(number) || number <= 0) {
    throw new Error("PR number must be a positive safe integer");
  }
  return String(number);
}

function runPR(
  opts: { cwd: string; repo?: string },
  args: string[]
): Promise<string> {
  if (opts.repo) args.push("--repo", opts.repo);
  return spawn("gh", ["pr", ...args], { cwd: opts.cwd });
}

/**
 * Find an existing open PR by head branch name.
 * Returns null if no matching PR exists.
 */
export async function findPR(opts: {
  head: string;
  cwd: string;
  repo?: string;
}): Promise<PRInfo | null> {
  const result = await runPR(opts, [
    "list",
    "--head",
    opts.head,
    "--json",
    "number,url",
    "--limit",
    "1",
  ]);
  let prs: { number: number; url: string }[];
  try {
    prs = JSON.parse(result);
  } catch {
    return null;
  }

  if (!Array.isArray(prs) || prs.length === 0) {
    return null;
  }

  return { number: prs[0].number, url: prs[0].url };
}

/**
 * Create a new pull request. Returns the PR number and URL.
 *
 * Uses --body-file with a temp file to avoid shell escaping issues
 * with multiline markdown content on Windows cmd.exe.
 */
export async function createPR(opts: {
  head: string;
  base: string;
  title: string;
  body: string;
  cwd: string;
  repo?: string;
}): Promise<PRInfo> {
  return withTempFile(opts.body, async (bodyFile) => {
    const result = await runPR(opts, [
      "create",
      "--head",
      opts.head,
      "--base",
      opts.base,
      "--title",
      opts.title,
      "--body-file",
      bodyFile,
    ]);

    // gh pr create outputs the PR URL on success
    const url = result.trim();
    const match = url.match(/\/pull\/(\d+)/);
    const number = match ? parseInt(match[1], 10) : 0;

    return { number, url };
  });
}

/**
 * Update an existing pull request's title and body.
 *
 * Uses --body-file with a temp file to avoid shell escaping issues
 * with multiline markdown content on Windows cmd.exe.
 */
export async function updatePR(opts: {
  number: number;
  title: string;
  body: string;
  cwd: string;
  repo?: string;
}): Promise<void> {
  const number = prNumber(opts.number);
  await withTempFile(opts.body, async (bodyFile) => {
    await runPR(opts, [
      "edit",
      number,
      "--title",
      opts.title,
      "--body-file",
      bodyFile,
    ]);
  });
}

/**
 * Close an existing pull request.
 *
 * If `body` is provided, the PR body is updated first (via `gh pr edit`), then
 * the PR is closed. Useful for posting a final "now up to date" message before
 * closing a stale sync PR.
 *
 * Uses --body-file with a temp file to avoid shell escaping issues with
 * multiline markdown content on Windows cmd.exe.
 */
export async function closePR(opts: {
  number: number;
  body?: string;
  cwd: string;
  repo?: string;
}): Promise<void> {
  const number = prNumber(opts.number);

  if (opts.body !== undefined) {
    await withTempFile(opts.body, async (bodyFile) => {
      await runPR(opts, ["edit", number, "--body-file", bodyFile]);
    });
  }

  await runPR(opts, ["close", number]);
}
