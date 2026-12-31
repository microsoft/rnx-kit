// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

/**
 * GitHub operations via the gh CLI.
 *
 * Provides functions for creating and managing pull requests using the GitHub
 * CLI (`gh`). Multiline bodies are sent over stdin using `--body-file -`.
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

import { spawn } from "./proc.ts";

// =============================================================================
// Types
// =============================================================================

export interface PRInfo {
  number: number;
  url: string;
}

// =============================================================================
// PR Operations
// =============================================================================

function validatePRNumber(number: number): void {
  if (!Number.isSafeInteger(number) || number <= 0) {
    throw new Error("PR number must be a positive safe integer");
  }
}

function parsePRUrl(url: unknown): PRInfo {
  if (typeof url !== "string" || !URL.canParse(url)) {
    throw new Error("Expected a pull request URL from gh");
  }
  const { protocol, pathname } = new URL(url);
  const match = /^\/[^/]+\/[^/]+\/pull\/([1-9]\d*)\/?$/.exec(pathname);
  if (!match || (protocol !== "https:" && protocol !== "http:")) {
    throw new Error("Expected a pull request URL from gh");
  }
  const number = Number(match[1]);
  validatePRNumber(number);
  return { number, url };
}

function runPR(
  opts: { cwd: string; repo?: string },
  args: string[],
  body?: string
): Promise<string> {
  if (body !== undefined) args.push("--body-file", "-");
  if (opts.repo) args.push("--repo", opts.repo);
  return spawn("gh", ["pr", ...args], { cwd: opts.cwd, input: body });
}

/**
 * Find an existing open PR by head branch name.
 * Only a successful, empty lookup means no matching PR exists.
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
  let prs: unknown;
  try {
    prs = JSON.parse(result);
  } catch (cause) {
    throw new Error("Expected JSON from gh pr list", { cause });
  }

  if (!Array.isArray(prs) || prs.length > 1) {
    throw new Error("Expected at most one pull request from gh pr list");
  }
  if (prs.length === 0) return null;

  const pr = parsePRUrl(prs[0]?.url);
  if (prs[0].number !== pr.number) {
    throw new Error("PR number does not match the URL from gh pr list");
  }
  return pr;
}

/** Create a new pull request. Returns the PR number and URL. */
export async function createPR(opts: {
  head: string;
  base: string;
  title: string;
  body: string;
  cwd: string;
  repo?: string;
}): Promise<PRInfo> {
  const result = await runPR(
    opts,
    ["create", "--head", opts.head, "--base", opts.base, "--title", opts.title],
    opts.body
  );
  return parsePRUrl(result.trim());
}

/** Update an existing pull request's title and body. */
export async function updatePR(opts: {
  number: number;
  title: string;
  body: string;
  cwd: string;
  repo?: string;
}): Promise<void> {
  validatePRNumber(opts.number);
  await runPR(
    opts,
    ["edit", String(opts.number), "--title", opts.title],
    opts.body
  );
}

/**
 * Close an existing pull request.
 *
 * If `body` is provided, the PR body is updated first (via `gh pr edit`), then
 * the PR is closed. Useful for posting a final "now up to date" message before
 * closing a stale sync PR.
 */
export async function closePR(opts: {
  number: number;
  body?: string;
  cwd: string;
  repo?: string;
}): Promise<void> {
  validatePRNumber(opts.number);
  const number = String(opts.number);

  if (opts.body !== undefined) {
    await runPR(opts, ["edit", number], opts.body);
  }

  await runPR(opts, ["close", number]);
}
