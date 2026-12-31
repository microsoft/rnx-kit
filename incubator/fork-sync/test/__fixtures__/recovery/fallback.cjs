// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

const fs = require("node:fs");
const path = require("node:path");
const [, , file, mode] = process.argv;

if (mode !== "unchanged") {
  fs.writeFileSync(file, "resolved\n");
  if (mode === "fail" || (mode === "partial" && path.basename(file) === "b")) {
    process.exitCode = 2;
  }
}
