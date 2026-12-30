import { deepEqual, equal, throws } from "node:assert/strict";
import { describe, it } from "node:test";
import { getRepositoryInfo, selectArtifact } from "../../src/remotes/github.ts";

describe("selectArtifact()", () => {
  it("selects the requested platform even when other artifacts come first", () => {
    deepEqual(
      selectArtifact("ios", [
        { id: 1, name: "build-logs" },
        { id: 2, name: "ios-artifact" },
      ]),
      { id: 2, filename: "ios-artifact.zip" }
    );
  });

  it("rejects names other than the platform artifact", () => {
    for (const name of ["../other", "sub\\other", "-other", "macos-artifact"]) {
      throws(
        () => selectArtifact("ios", [{ id: 1, name }]),
        /No build artifact/
      );
    }
  });
});

describe("getRepositoryInfo()", () => {
  const currentInfo = {
    owner: "microsoft",
    repo: "rnx-kit",
  };

  it("returns owner and repository name", () => {
    const gitUrls = [
      undefined,
      "https://github.com/microsoft/rnx-kit.git",
      "git@github.com:microsoft/rnx-kit.git",
    ];
    for (const url of gitUrls) {
      deepEqual(getRepositoryInfo("origin", url), currentInfo);
    }
  });

  it("returns undefined if source is not 'github.com'", () => {
    const azureUrl = "https://dev.azure.com/microsoft/rnx-kit";
    equal(getRepositoryInfo("origin", azureUrl), undefined);
  });
});
