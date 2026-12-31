# @rnx-kit/tools-windows

## 0.2.2

### Patch Changes

- 5e0b388: Update the `semver` bundled with `align-deps` and the `fast-xml-parser` dependency
  of the Apple and Windows tools to address denial-of-service vulnerabilities.
- 1d84df1: Check Windows package names and application IDs against the MSIX manifest
  rules before installing or retrying a deployment.

## 0.2.1

### Patch Changes

- bc907ce: Bumped `fast-xml-parser` to address a security vulnerability

## 0.2.0

### Minor Changes

- 3afb5fa: Bump minimum Node version to 16.17

### Patch Changes

- Updated dependencies [3afb5fa]
  - @rnx-kit/tools-shell@0.2.0

## 0.1.0

### Minor Changes

- de64a75: `@rnx-kit/tools-windows` is a collection of functions for deploying
  apps on Windows

### Patch Changes

- Updated dependencies [8c242dc]
  - @rnx-kit/tools-shell@0.1.0
