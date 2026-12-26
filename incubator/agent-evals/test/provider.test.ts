import { deepEqual, equal, rejects } from "node:assert/strict";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { git } from "../src/provider/checkout.ts";
import { github, parseRepository } from "../src/provider/github.ts";
import CopilotSessionProvider, {
  endBranch,
  forkPoint,
  resolveRepository,
} from "../src/provider/provider.ts";

describe("parseRepository()", () => {
  it("returns `owner/repo` from HTTPS URLs", () => {
    equal(parseRepository("https://github.com/owner/repo"), "owner/repo");
    equal(parseRepository("https://github.com/owner/repo.git"), "owner/repo");
    equal(parseRepository("https://github.com/owner/repo/"), "owner/repo");
    equal(
      parseRepository("https://user@ghe.example.com/owner/repo.git\n"),
      "owner/repo"
    );
  });

  it("returns `owner/repo` from SSH URLs", () => {
    equal(parseRepository("git@github.com:owner/repo.git"), "owner/repo");
    equal(parseRepository("ssh://git@github.com/owner/repo"), "owner/repo");
  });

  it("keeps dots in repository names", () => {
    equal(
      parseRepository("https://github.com/owner/repo.js.git"),
      "owner/repo.js"
    );
  });

  it("returns `undefined` for URLs without owner and repository", () => {
    equal(parseRepository(""), undefined);
    equal(parseRepository("repo"), undefined);
  });
});

describe("resolveRepository()", () => {
  const root = fileURLToPath(new URL("..", import.meta.url));

  it("returns the configured repository", async () => {
    equal(
      await resolveRepository(root, github, {
        repository: "owner/repo",
        remote: "does-not-exist",
      }),
      "owner/repo"
    );
  });

  it("throws if the remote does not exist", async () => {
    await rejects(
      resolveRepository(root, github, { remote: "does-not-exist" }),
      {
        message:
          "Could not determine the repository from remote 'does-not-exist'; set 'repository' in the provider config",
      }
    );
  });
});

describe("endBranch()", () => {
  // Newest entry first, as listed by `git reflog`
  const reflog = [
    "HEAD@{600}\tBranch: renamed refs/heads/fix/bug to refs/heads/fix/crash",
    "HEAD@{500}\tBranch: renamed refs/heads/other to refs/heads/fix/bug",
    "HEAD@{400}\tcommit: Fix bug",
    "HEAD@{300}\tcheckout: moving from feature to fix/bug",
    "HEAD@{200}\tcheckout: moving from main to feature",
    "HEAD@{100}\tcheckout: moving from feature to main",
    "",
  ].join("\n");

  it("returns the branch of the last checkout during the session", () => {
    equal(endBranch(reflog, "main", 150_000, 250_000), "feature");
    // Times are rounded outwards to whole seconds
    equal(endBranch(reflog, "main", 200_999, 299_000), "feature");
    equal(endBranch(reflog, "main", 200_999, 299_001), "fix/crash");
  });

  it("follows renames of the branch, also after the session", () => {
    equal(endBranch(reflog, "main", 150_000, 450_000), "fix/crash");
    equal(endBranch(reflog, "fix/bug", 550_000, 650_000), "fix/crash");
  });

  it("returns the start branch if the session did not switch branches", () => {
    equal(endBranch(reflog, "main", 310_000, 450_000), "main");
    equal(endBranch(reflog, "main", 0, 50_000), "main");
    equal(endBranch("", undefined, 0, 500_000), undefined);
  });
});

describe("forkPoint()", () => {
  // `forkPoint()` runs the real `git`, so it needs a real repository
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "agent-evals-test-"));
  const commits: Record<string, string> = {};

  async function commit(name: string): Promise<void> {
    await git(root, [
      "-c",
      "user.name=test",
      "-c",
      "user.email=test@example.com",
      "commit",
      "--quiet",
      "--allow-empty",
      "--no-verify",
      "--no-gpg-sign",
      "-m",
      name,
    ]);
    commits[name] = (await git(root, ["rev-parse", "HEAD"])).trim();
  }

  // main:    A - B
  //           \   \
  // old:       C   \
  // feature:        D
  before(async () => {
    await git(root, ["init", "--quiet", "--initial-branch=main"]);
    await commit("A");
    await git(root, ["switch", "--quiet", "-c", "old"]);
    await commit("C");
    await git(root, ["switch", "--quiet", "main"]);
    await commit("B");
    await git(root, ["switch", "--quiet", "-c", "feature"]);
    await commit("D");
    await git(root, ["switch", "--quiet", "main"]);
    await git(root, ["update-ref", "refs/remotes/origin/main", commits["B"]]);
  });

  after(() => {
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 3 });
  });

  it("skips commits that landed on the base branch during the session", async () => {
    const config = { baseBranch: "main" };
    const { A, B, D } = commits;
    equal(await forkPoint(root, config, "feature", A, D), B);
  });

  it("returns the start commit if it follows the fork point", async () => {
    const config = { baseBranch: "main" };
    const { A, C, D } = commits;
    equal(await forkPoint(root, config, "old", C, C), C);
    equal(await forkPoint(root, config, "feature", D, D), D);
    equal(await forkPoint(root, config, "old", A, C), A);
  });

  it("returns the start commit on the base branch", async () => {
    const { A, B } = commits;
    equal(await forkPoint(root, { baseBranch: "main" }, "main", A, B), A);
  });

  it("returns the start commit if the base branch is not found", async () => {
    const { A, D } = commits;
    equal(await forkPoint(root, { baseBranch: "trunk" }, "feature", A, D), A);
    equal(await forkPoint(root, { remote: "none" }, "feature", A, D), A);
  });

  it("defaults to the default branch of the remote", async () => {
    const { A, B, D } = commits;
    await git(root, ["remote", "add", "upstream", root]);
    await git(root, ["update-ref", "refs/remotes/upstream/main", B]);
    equal(await forkPoint(root, { remote: "upstream" }, "feature", A, D), B);

    await git(root, [
      "symbolic-ref",
      "refs/remotes/origin/HEAD",
      "refs/remotes/origin/main",
    ]);
    equal(await forkPoint(root, {}, "feature", A, D), B);
  });
});

describe("CopilotSessionProvider.callApi()", () => {
  it("rejects invalid pull request numbers", async () => {
    const provider = new CopilotSessionProvider();

    for (const pullRequest of ["0", "012", "-1", "1e3", "1; rm -rf /"]) {
      await rejects(
        provider.callApi("", { vars: { pullRequest } }),
        new Error(`Invalid pull request number: ${pullRequest}`)
      );
    }
  });

  it("audits the start branch when a session amends its start commit without switching branches", async () => {
    const start = 1700000000;
    const sessionId = "amended-start-commit";
    const prevHome = process.env["COPILOT_HOME"];
    const prevCwd = process.cwd();
    const home = fs.mkdtempSync(path.join(os.tmpdir(), "agent-evals-home-"));
    const repo = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), "agent-evals-repo-"))
    );

    const runGit = (time: number, ...args: string[]): string => {
      const date = `${time} +0000`;
      return execFileSync(
        "git",
        ["-c", "user.name=test", "-c", "user.email=test@example.com", ...args],
        {
          cwd: repo,
          encoding: "utf-8",
          env: {
            ...process.env,
            GIT_AUTHOR_DATE: date,
            GIT_COMMITTER_DATE: date,
          },
        }
      );
    };

    const commitAt = (time: number, ...args: string[]): void => {
      runGit(time, "add", "--all");
      runGit(time, "commit", "--quiet", "--no-verify", "--no-gpg-sign", ...args);
    };

    try {
      process.env["COPILOT_HOME"] = home;
      process.chdir(repo);

      runGit(start - 100, "init", "--quiet", "--initial-branch=main");
      fs.writeFileSync(path.join(repo, "README.md"), "# repo\n");
      commitAt(start - 100, "-m", "Initial commit");
      runGit(start - 90, "checkout", "--quiet", "-b", "feature");
      fs.writeFileSync(path.join(repo, "wip.txt"), "wip\n");
      commitAt(start - 90, "-m", "WIP");
      const headCommit = runGit(start, "rev-parse", "HEAD").trim();

      fs.writeFileSync(path.join(repo, "new.txt"), "new\n");
      commitAt(start + 10, "--amend", "-m", "Add feature");

      const timestamp = (time: number) => new Date(time * 1000).toISOString();
      const events = [
        {
          type: "session.start",
          timestamp: timestamp(start),
          data: {
            context: { cwd: repo, gitRoot: repo, branch: "feature", headCommit },
          },
        },
        {
          type: "user.message",
          timestamp: timestamp(start + 1),
          data: { content: "Add new.txt to the commit" },
        },
        {
          type: "assistant.message",
          timestamp: timestamp(start + 30),
          data: { content: "Done" },
        },
      ];
      const dir = path.join(home, "session-state", sessionId);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, "events.jsonl"),
        events.map((event) => JSON.stringify(event)).join("\n") + "\n"
      );

      const provider = new CopilotSessionProvider({
        config: { repository: "owner/repo" },
      });
      const result = await provider.callApi("", {
        vars: { copilotSession: sessionId },
      });

      equal("error" in result ? result.error : undefined, undefined);
      if ("error" in result) {
        return;
      }

      equal(result.metadata.branch, "feature");
      equal(result.metadata.baseCommit, headCommit);
      deepEqual(
        result.output.files.map(({ path: filePath, status }) => ({
          path: filePath,
          status,
        })),
        [{ path: "new.txt", status: "added" }]
      );
    } finally {
      process.chdir(prevCwd);
      if (prevHome === undefined) {
        delete process.env["COPILOT_HOME"];
      } else {
        process.env["COPILOT_HOME"] = prevHome;
      }
      fs.rmSync(home, { recursive: true, force: true, maxRetries: 3 });
      fs.rmSync(repo, { recursive: true, force: true, maxRetries: 3 });
    }
  });
});
