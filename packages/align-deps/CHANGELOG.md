# Change Log - @rnx-kit/align-deps

## 5.0.2

### Patch Changes

- 5e0b388: Update the `semver` bundled with `align-deps` and the `fast-xml-parser` dependency
  of the Apple and Windows tools to address denial-of-service vulnerabilities.
- ed33844: Add profile for 0.89

## 5.0.1

### Patch Changes

- c02c930: Add profile for 0.88

## 5.0.0

### Major Changes

- f35ba6b: Removed support for the legacy `dep-check` config schema

  `align-deps` no longer reads or migrates the legacy config keys
  `reactNativeVersion`, `reactNativeDevVersion`, `capabilities`, and
  `customProfiles`. Configuration must now be declared under `rnx-kit.alignDeps`.
  The `--migrate-config` flag has been removed along with
  `@rnx-kit/config`'s `getKitCapabilities()`.

  Packages still using the old schema now fail with a `legacy-configuration`
  error that points to the migration command below. To migrate them, run the last
  version that supported it:

  ```sh
  npx @rnx-kit/align-deps@^4 --migrate-config --write
  ```

### Patch Changes

- Updated dependencies [f35ba6b]
  - @rnx-kit/types-kit-config@2.0.0
  - @rnx-kit/types-node@1.0.1

## 4.2.0

### Minor Changes

- b37e653: Added `--why` for displaying why a package was included

## 4.1.0

### Minor Changes

- f7d8b07: Added `--check-overrides` for warning about `resolutions`/`overrides` entries that pin a managed dependency outside the current profiles
- 8e3502c: `align-deps` now removes stale/renamed dependencies when aligning a package. A stale package is only removed when the capability that supersedes it is actually being managed e.g., the `@react-native-community/async-storage` package is only removed when the `storage` capability is declared. Packages that `align-deps` doesn't manage are never touched.

## 4.0.6

### Patch Changes

- b18ab02: Address potential ReDoS vulnerability in `--init` command
- 27a7b9b: Fixed `--init` failing when `react-native` is declared with whitespace in its version range, e.g. `>= 0.72.0`
- Updated dependencies [d2c22b2]
  - @rnx-kit/types-kit-config@1.0.1

## 4.0.5

### Patch Changes

- a0b82c6: Improved banned packages check
- 5319ac1: Cache read package manifests to avoid re-reading and parsing the same `package.json` files while iterating over dependencies
- afe950d: Use `oxc-resolver` to crawl transitive dependencies
- 1e3d899: Reduce cache overhead and replace `BoundedCache` with a `Map`

## 4.0.4

### Patch Changes

- 938ad46: Cache merged presets
- f65b474: Bumped `js-yaml` to v5
- cd38d87: Add profile for 0.87
- 53498db: Avoid parsing package manifest a second time when an `align-deps` config is not found the first time
- 53498db: Avoid parsing package manifest twice while gathering requirements from transitive dependencies

## 4.0.3

### Patch Changes

- f31349a: Bump `yargs` to v17

## 4.0.2

### Patch Changes

- 63378ab: Add profile for 0.86

## 4.0.1

### Patch Changes

- 0a105be: Automatically group log lines on GitHub Actions and Azure Pipelines

## 4.0.0

### Major Changes

- fe496b4: Use `node:util.styleText`, bumping minimum Node version to 20.18

## 3.5.0

### Minor Changes

- 61a2965: Bump package to bundle updates to config with minor version changes

## 3.4.8

### Patch Changes

- 3fa3488: Bumped `react-native-test-app` to support React Native for macOS/Windows up to 0.82

## 3.4.7

### Patch Changes

- 9ee8e97: Bump to retry publishing

## 3.4.6

### Patch Changes

- d58e4bf: Fixed root workspace being checked twice depending on configuration

## 3.4.5

### Patch Changes

- 2b749d6: Fixed `react-native-svg` version being incorrectly constrained

## 3.4.4

### Patch Changes

- a5b6c8c: Add profile for 0.85

## 3.4.3

### Patch Changes

- 945813d: Fixed vigilant mode not handling `catalog:` in peer dependencies

## 3.4.2

### Patch Changes

- edf9426: Bump `react-native` to 0.81.6 in the React Native 0.81 preset
- 31e3bc8: Split out types for bundling, kit configuration, and package
  manifests into dedicated packages"
- Updated dependencies [31e3bc8]
  - @rnx-kit/types-kit-config@1.0.0
  - @rnx-kit/types-node@1.0.0

## 3.4.1

### Patch Changes

- cd9e0b5: Add profile for 0.84

## 3.4.0

### Minor Changes

- d13f8a7: Align react-native-screens capability with the project README

## 3.3.4

### Patch Changes

- f2b9faa: Add profile for 0.83

## 3.3.3

### Patch Changes

- 72a98f6: Bumped `js-yaml` to address potential prototype pollution

## 3.3.2

### Patch Changes

- 647a678: Don't read the current package's manifest from disk twice

## 3.3.1

### Patch Changes

- 691ec7d: Support Bun catalogs

## 3.3.0

### Minor Changes

- d55311e: Added command for exporting catalogs

### Patch Changes

- 9271487: Allow specifying presets for catalogs
- b569de1: Fixed `--mode=allow-subset` not handling `catalog:`

## 3.2.4

### Patch Changes

- 2d34b01: Add profile for 0.82

## 3.2.3

### Patch Changes

- b31498b: Fixed a prototype-polluting assignment vulnerability

## 3.2.2

### Patch Changes

- 3529107: Declare package exports

## 3.2.1

### Patch Changes

- 46a41d0: Add profile for 0.81

## 3.2.0

### Minor Changes

- 46d657f: Use react-native-screens `>=4.0 <4.5` for React Native 0.76 as 4.4.0
  of it is the latest compatible with React Native 0.76 when using Fabric and
  4.0.0+ is needed to work correctly with react-navigation 7.x

### Patch Changes

- 33a9ae1: Changed the output to make errors appear more grouped and easier to
  read

## 3.1.0

### Minor Changes

- 6d82b98: use react-navigation v7 since react-native@0.76 for better support of
  New Arch

## 3.0.8

### Patch Changes

- 092f2c1: Fixed `--no-unmanaged` not being parsed correctly

## 3.0.7

### Patch Changes

- 828f2c9: Added profile for 0.80

## 3.0.6

### Patch Changes

- c4c2df9: Bump community CLI and Metro patch versions

## 3.0.5

### Patch Changes

- ad32e02: Add profile for 0.79

## 3.0.4

### Patch Changes

- f883f3e: Added profile for 0.78

## 3.0.3

### Patch Changes

- 16b7ee6: Added profile for 0.77

## 3.0.2

### Patch Changes

- dd8389b: Added profile for 0.76

## 3.0.1

### Patch Changes

- 04b2f32: Sanitize input capabilities

## 3.0.0

### Major Changes

- 3afb5fa: Bump minimum Node version to 16.17

## 2.5.5

### Patch Changes

- cf2e9e7: Moved Commander config from `@rnx-kit/cli` to `@rnx-kit/align-deps`

## 2.5.4

### Patch Changes

- 03e22c7: Update dependencies for 0.74, 0.75

## 2.5.3

### Patch Changes

- 70f5fdd: `@react-native-community/cli` must be a direct dependency starting
  with 0.75

## 2.5.2

### Patch Changes

- 51da1cf: Bump `react-native-test-app` to properly support `react-native-macos`
  0.74
- d21adb8: Correctly mark `react-native-test-app` as dev-only

## 2.5.1

### Patch Changes

- 5a92320: Added profile for react-native 0.75

## 2.5.0

### Minor Changes

- 9a2775d: Allow exact and version range subsets with `--diff-mode allow-subset`

## 2.4.7

### Patch Changes

- bad9c1e: Add core-visionos capability

## 2.4.6

### Patch Changes

- 917af0f: Update the `react-native-webview` recommended version to the one that
  supports visionOS, and includes fixes for building with the new architecture
  on macOS and Windows

## 2.4.5

### Patch Changes

- 468292f: Recommend `datetime-picker` version compatible with new architecture
  and visionOS

## 2.4.4

### Patch Changes

- e93f8d9: Update `profile-0.73` to recommend visionOS compatible versions

## 2.4.3

### Patch Changes

- 4b8a674: Added profile for react-native 0.74

## 2.4.2

### Patch Changes

- 1209e09: Use colors from `@rnx-kit/console` and drop `chalk`

## 2.4.1

### Patch Changes

- e7ad713: `--write` should add capabilities when used with `--no-unmanaged`

## 2.4.0

### Minor Changes

- 26e34b7: Added a flag, `--no-unmanaged`, to make unmanaged capabilities errors

## 2.3.4

### Patch Changes

- 8dcfd1e: Ensure `react-native-screens` works with New Arch enabled on both
  0.72 and 0.73

## 2.3.3

### Patch Changes

- 8083856: Tell users to migrate from `@react-native-community/eslint-config` to
  `@react-native/eslint-config`

## 2.3.2

### Patch Changes

- 21ded4c: Ensure `react-native-safe-area-context` works with New Arch enabled
  on both 0.72 and 0.73

## 2.3.1

### Patch Changes

- e5048f7e: `metro-react-native-babel-transformer` was renamed to
  `@react-native/metro-babel-transformer`

## 2.3.0

### Minor Changes

- 92445e67: Added profile for react-native 0.73

## 2.2.6

### Patch Changes

- 188482ab: Throw if a capability is missing name or version

## 2.2.5

### Patch Changes

- 46732af1: Bump `react-native-svg` for Xcode 15 build fix

## 2.2.4

### Patch Changes

- c9eafa48: Added profile for react-native 0.72

## 2.2.3

### Patch Changes

- 40a9b023: Replace `lodash`

## 2.2.2

### Patch Changes

- f1dfcf6b: Inline helper functions

## 2.2.1

### Patch Changes

- 4d3bcfbd: Print packages that have been excluded

## 2.2.0

### Minor Changes

- 162b1dd5: When in vigilant mode, also suggest capabilities that can be added.
  This is only warning as there are legitimate reasons to not have dependencies
  managed by align-deps. For instance, the maintainers of AsyncStorage would not
  want to use the `storage` capability.
- 162b1dd5: The output format of regular and vigilant mode has been changed to
  be more legible and more consistent with each other.

## 2.1.4

### Patch Changes

- d4059e0b: Ensure non-empty preset when in vigilant mode

## 2.1.3

### Patch Changes

- ea68e9b3: Fix `--write` not writing all reported misalignments when in
  "vigilant" mode

## 2.1.2

### Patch Changes

- 8198e0b8: Always run the unconfigured check following the configured one when
  in "vigilant" mode

## 2.1.1

### Patch Changes

- cdac1d22: Validate input package paths

## 2.1.0

### Minor Changes

- 15baa5d5: Add `@react-native-community/cli` to profiles

## 2.0.4

### Patch Changes

- f6dced6d: Bump dependencies that have updated New Arch support

## 2.0.3

### Patch Changes

- f3ec2994: Add profile for react-native 0.71

## 2.0.2

### Patch Changes

- ceb63587: Fix `--exclude-packages` not working with plain check
- d2468c3d: Improve requirements check

## 2.0.1

### Patch Changes

- 430dd69a: Fix not being able to load `microsoft/react-native`

## 2.0.0

### Major Changes

- fbff74c8: `dep-check` has been renamed to `align-deps`

  ### Bug Fixes
  - Improved error messages: Messages should now contain the offending
    `package.json` and/or the profile causing issues.
  - Diff output has been reduced to only include the relevant sections.

  ### BREAKING CHANGES
  - A new config schema was introduced in this release
    - The old config will still work, but you are advised to migrate as soon as
      possible
    - The tool will help you migrate your config
    - For more details, read the RFC:
      https://github.com/microsoft/rnx-kit/blob/rfcs/text/0001-dep-check-v2.md#summary
  - Because of the new config schema, a couple of flags had to be replaced:
    - `--custom-profiles my-preset` is replaced with
      `--presets microsoft/react-native,my-preset`
    - `--vigilant 0.70` is replaced with `--requirements react-native@0.70`
  - Apps that used to declare multiple react-native versions will now fail
  - Capabilities that are declared at the root of the preset are no longer
    supported

## 1.13.1

### Patch Changes

- fda5a3fb: `@types/react-native` won't be needed from 0.71 on
- 86bf8afa: Bump `react-native-safe-area-context` for 0.70

## 1.13.0

### Minor Changes

- 127b2bee: Do not warn for recent react-native-linear-gradient versions

## 1.12.23

### Patch Changes

- c067c1be: Allow specifying multiple packages on command line

## 1.12.22

### Patch Changes

- 17b7666f: react-native-gesture-handler 2.6.0 supports react-native 0.70

## 1.12.21

### Patch Changes

- e78e4dae: Added profile for react-native 0.70
- e3fd2c45: change file not found error to warning

## 1.12.20

### Patch Changes

- cc0ac7bf: - 0.68
  - @react-native-clipboard/clipboard -> ^1.10
  - react-native-svg -> ^12.3
  - react-native-webview -> ^11.22.6
  - 0.69
    - @react-native-async-storage/async-storage -> ^1.17.7
    - @react-native-masked-view/masked-view -> ^0.2.7
    - react-native-reanimated -> ^2.9
    - react-native-screens -> ^3.14.1
    - react-native-webview -> ^11.23

## 1.12.19

### Patch Changes

- ac77ec69: Bump for a build with latest @rnx-kit dependencies

## 1.12.18

### Patch Changes

- 37245c33: Introducing `@rnx-kit/tools-workspaces`, a collection of tools for
  working with workspaces.

## 1.12.17

### Patch Changes

- 641edba5: Add profile for react-native 0.69

## 1.12.16

### Patch Changes

- 1edb9acd: Fix dep-check failing to visit dependencies in a repository using
  pnpm or pnpm-like solutions

## 1.12.15

### Patch Changes

- 4b777cf9: Bumps `@react-navigation/native` and `@react-navigation/stack` to
  6.0.8 and 6.2.0 respectively for 0.66.

## 1.12.14

### Patch Changes

- 569a099: Bump @rnx-kit/tools-node to v1.2.7

## 1.12.13

### Patch Changes

- cb795e3: Omit empty sections from the manifest

## 1.12.12

### Patch Changes

- 3ee09f6: Fix Rush workspaces not being detected when set up as a post-install
  step

## 1.12.11

### Patch Changes

- d950055: Dependencies should be sorted lexicographically

## 1.12.10

### Patch Changes

- d48475b: Allow specifying `--custom-profiles` with `--init`

## 1.12.9

### Patch Changes

- b09c0bb: react-native-gestures 2.3.0 works with react-native 0.68
- b09c0bb: reanimated 2.5.0 supports react-native 0.68
- b09c0bb: react-native-screens 3.13.1 now supports Fabric

## 1.12.8

### Patch Changes

- 4a2bd9a: react-native-lazy-index was renamed to
  @rnx-kit/react-native-lazy-index

## 1.12.7

### Patch Changes

- 2169c8f: Add more descriptive error message when validating manifest

## 1.12.6

### Patch Changes

- a4988f1: Explicitly declare support for Node 12+
- 89af18f: Fix dev version being set regardless of whether a package was
  configured when running in `--vigilant` mode

## 1.12.5

### Patch Changes

- 3b43647: Keep version ranges defined in `peerDependencies` if they are a
  superset
- 6bddfc6: Fix dev version not being set correctly in `--vigilant` mode

## 1.12.4

### Patch Changes

- 0eb8b8b: Bump workspace-tools to 0.18.2 for performance improvements
- 64ce5a1: Bump react-native-screens for 0.66 and 0.68

## 1.12.3

### Patch Changes

- 4c747fd: Add profile for react-native 0.68
- 730a167: Also look for react-native under `devDependencies`

## 1.12.2

### Patch Changes

- b7e60e9: Don't fail on profiles that contain only common dependencies

## 1.12.1

### Patch Changes

- 55106b7: Bump react-native-test-app to 1.0.6 to fix Gradle running out of heap
  space during the lint task on some machines.

## 1.12.0

### Minor Changes

- f385a26: Allow declaring common capabilities at the root level

### Patch Changes

- 868be32: Bump react-native-test-app to 0.11.4 to support react-native-macos
  0.66
- d10f4b0: Use react-native-test-app 1.0 from react-native 0.66+

## 1.11.0

### Minor Changes

- ca8c634: dep-check should pick up `customProfiles` when running in
  `--vigilant` mode to allow individual packages to use different profiles
  without having to re-declare which React Native versions they support.

### Patch Changes

- 0f7793e: Bump react-native-test-app 0.11.2 to support react-native 0.67

## 1.10.2

### Patch Changes

- feb1613: fix(dep-check): bump react-native-test-app to 0.11.0

## 1.10.1

### Patch Changes

- 80a9e64: Bump react-native-test-app to 0.10.2
- 8f868c4: Bump react-native-test-app to 0.10.1

## 1.10.0

### Minor Changes

- 32b681b: All dependencies of all packages, including configured ones, should
  be checked when `--vigilant` is specified.

## 1.9.6

### Patch Changes

- 9816461: Fix loading of custom profiles from relative paths

## 1.9.5

Tue, 30 Nov 2021 17:24:14 GMT

### Patches

- Bump @rnx-kit/console to v1.0.11
- Bump @rnx-kit/tools-language to v1.2.6
- Bump @rnx-kit/tools-node to v1.2.6

## 1.9.4

Thu, 18 Nov 2021 20:51:05 GMT

### Patches

- Bump @rnx-kit/console to v1.0.10
- Bump @rnx-kit/tools-language to v1.2.5
- Bump @rnx-kit/tools-node to v1.2.5

## 1.9.3

Tue, 16 Nov 2021 14:33:15 GMT

### Patches

- Bump netinfo to fix autolinking on Windows
  (4123478+tido64@users.noreply.github.com)

## 1.9.2

Mon, 15 Nov 2021 12:33:07 GMT

### Patches

- Bump clipboard for react-native update fixes
  (4123478+tido64@users.noreply.github.com)

## 1.9.1

Fri, 12 Nov 2021 13:04:39 GMT

### Patches

- Fix dep-check not being executable (4123478+tido64@users.noreply.github.com)

## 1.9.0

Thu, 11 Nov 2021 17:49:21 GMT

### Minor changes

- Bundle dep-check to avoid conflicting dependencies, and to make the
  installation footprint smaller. (4123478+tido64@users.noreply.github.com)

## 1.8.18

Mon, 08 Nov 2021 10:20:15 GMT

### Patches

- Bump @rnx-kit/config to v0.4.19

## 1.8.17

Fri, 05 Nov 2021 19:24:49 GMT

### Patches

- Bump @rnx-kit/config to v0.4.18
- Bump @rnx-kit/console to v1.0.9
- Bump @rnx-kit/tools-language to v1.2.4
- Bump @rnx-kit/tools-node to v1.2.4

## 1.8.16

Fri, 05 Nov 2021 07:33:42 GMT

### Patches

- Bump @rnx-kit/config to v0.4.17
- Bump @rnx-kit/console to v1.0.8
- Bump @rnx-kit/tools-language to v1.2.3
- Bump @rnx-kit/tools-node to v1.2.3

## 1.8.15

Wed, 03 Nov 2021 18:15:39 GMT

### Patches

- Bump @rnx-kit/config to v0.4.16
- Bump @rnx-kit/console to v1.0.7
- Bump @rnx-kit/tools-language to v1.2.2
- Bump @rnx-kit/tools-node to v1.2.2

## 1.8.14

Mon, 01 Nov 2021 13:46:13 GMT

### Patches

- Bump @rnx-kit/config to v0.4.15
- Bump @rnx-kit/console to v1.0.6
- Bump @rnx-kit/tools-language to v1.2.1
- Bump @rnx-kit/tools-node to v1.2.1

## 1.8.13

Sat, 30 Oct 2021 07:50:51 GMT

### Patches

- Bump @rnx-kit/config to v0.4.14
- Bump @rnx-kit/tools-language to v1.2.0
- Bump @rnx-kit/tools-node to v1.2.0

## 1.8.12

Fri, 29 Oct 2021 14:13:32 GMT

### Patches

- Recommend react-native-reanimated@^2.2.4 for 0.67
  (4123478+tido64@users.noreply.github.com)

## 1.8.11

Fri, 29 Oct 2021 12:14:31 GMT

### Patches

- Bump @rnx-kit/config to v0.4.13
- Bump @rnx-kit/console to v1.0.5
- Bump @rnx-kit/tools-language to v1.1.4
- Bump @rnx-kit/tools-node to v1.1.6

## 1.8.10

Fri, 29 Oct 2021 10:31:10 GMT

### Patches

- Bump @rnx-kit/config to v0.4.12
- Bump @rnx-kit/console to v1.0.4
- Bump @rnx-kit/tools-language to v1.1.3
- Bump @rnx-kit/tools-node to v1.1.5

## 1.8.9

Fri, 29 Oct 2021 08:51:30 GMT

### Patches

- Bump @rnx-kit/config to v0.4.11
- Bump @rnx-kit/console to v1.0.3
- Bump @rnx-kit/tools-language to v1.1.2
- Bump @rnx-kit/tools-node to v1.1.4

## 1.8.8

Tue, 26 Oct 2021 17:22:16 GMT

### Patches

- Bumped react-native-reanimated for 0.66, and added profile for 0.67
  (4123478+tido64@users.noreply.github.com)

## 1.8.7

Thu, 14 Oct 2021 07:54:03 GMT

### Patches

- Bump react-native-test-app to ^0.9.0 (4123478+tido64@users.noreply.github.com)

## 1.8.6

Wed, 29 Sep 2021 11:02:41 GMT

### Patches

- add jest, add meta for core testing, stabilize core with react capability
  (lsciandra@microsoft.com)
- Bump @rnx-kit/config to v0.4.10

## 1.8.5

Wed, 29 Sep 2021 09:09:11 GMT

### Patches

- Make profile for 0.66 public (4123478+tido64@users.noreply.github.com)

## 1.8.4

Mon, 27 Sep 2021 12:28:41 GMT

### Patches

- Add react dom and test renderer to capabilities (lsciandra@microsoft.com)
- Bump @rnx-kit/config to v0.4.9

## 1.8.3

Mon, 27 Sep 2021 10:56:47 GMT

### Patches

- Add metro babel preset to capabilities (lsciandra@microsoft.com)
- Bump @rnx-kit/config to v0.4.8

## 1.8.2

Tue, 14 Sep 2021 15:28:16 GMT

### Patches

- Bump async-storage to 1.15.8. It contains fixes for building Android on
  react-native 0.65. (4123478+tido64@users.noreply.github.com)

## 1.8.1

Mon, 13 Sep 2021 17:38:26 GMT

### Patches

- Updated profile 0.65 with latest versions. Added a preliminary profile for
  0.66. (4123478+tido64@users.noreply.github.com)

## 1.8.0

Wed, 08 Sep 2021 07:04:15 GMT

### Minor changes

- Add support for dependencies and meta packages
  (4123478+tido64@users.noreply.github.com)

## 1.7.11

Wed, 08 Sep 2021 06:42:50 GMT

### Patches

- Also check workspace root package (4123478+tido64@users.noreply.github.com)
- Bump @rnx-kit/dep-check to v1.7.11 (4123478+tido64@users.noreply.github.com)

## 1.7.10

Mon, 06 Sep 2021 06:57:59 GMT

### Patches

- When upgrading profile version, also remove `reactNativeDevVersion` if
  `kitType` is `app` (4123478+tido64@users.noreply.github.com)

## 1.7.9

Fri, 03 Sep 2021 12:18:30 GMT

### Patches

- Preserve the indentation when modifying `package.json`
  (4123478+tido64@users.noreply.github.com)
- Bump @rnx-kit/dep-check to v1.7.9 (4123478+tido64@users.noreply.github.com)

## 1.7.8

Fri, 03 Sep 2021 09:49:28 GMT

### Patches

- Fix broken `--init` due to loose and init being mutually exclusive, but
  `--loose` has a default value. (4123478+tido64@users.noreply.github.com)

## 1.7.7

Tue, 31 Aug 2021 10:50:41 GMT

### Patches

- Bump @rnx-kit/dep-check to v1.7.7 (4123478+tido64@users.noreply.github.com)

## 1.7.6

Tue, 31 Aug 2021 06:43:13 GMT

### Patches

- Stricter handling of errors (4123478+tido64@users.noreply.github.com)
- Bump @rnx-kit/dep-check to v1.7.6 (4123478+tido64@users.noreply.github.com)

## 1.7.5

Fri, 27 Aug 2021 18:41:43 GMT

### Patches

- Bump @rnx-kit/dep-check to v1.7.5 (4123478+tido64@users.noreply.github.com)

## 1.7.4

Wed, 25 Aug 2021 08:52:48 GMT

### Patches

- Bump @rnx-kit/dep-check to v1.7.4 (afoxman@microsoft.com)

## 1.7.3

Wed, 25 Aug 2021 07:32:57 GMT

### Patches

- Bump @rnx-kit/dep-check to v1.7.3 (afoxman@microsoft.com)

## 1.7.2

Sat, 21 Aug 2021 08:22:48 GMT

### Patches

- Integrate tools package and other common libraries throughout monorepo,
  removing custom code. (afoxman@microsoft.com)
- Bump @rnx-kit/dep-check to v1.7.2 (afoxman@microsoft.com)

## 1.7.1

Thu, 19 Aug 2021 07:59:20 GMT

### Patches

- Fix error messages accumulating when gathering requirements
  (4123478+tido64@users.noreply.github.com)

## 1.7.0

Wed, 18 Aug 2021 14:54:20 GMT

### Minor changes

- Allow apps to depend on a newer version of React Native than their
  dependencies declare support for via the `--loose` flag.
  (4123478+tido64@users.noreply.github.com)

## 1.6.0

Tue, 17 Aug 2021 09:36:56 GMT

### Minor changes

- Add command for setting react-native version
  (4123478+tido64@users.noreply.github.com)

## 1.5.21

Fri, 13 Aug 2021 13:30:40 GMT

### Patches

- Correct hermes-engine version for react-native 0.65
  (4123478+tido64@users.noreply.github.com)

## 1.5.20

Fri, 06 Aug 2021 22:07:45 GMT

### Patches

- Bump @rnx-kit/dep-check to v1.5.20 (afoxman@microsoft.com)

## 1.5.19

Fri, 06 Aug 2021 18:05:53 GMT

### Patches

- Bump @rnx-kit/dep-check to v1.5.19 (afoxman@microsoft.com)

## 1.5.18

Wed, 04 Aug 2021 10:08:23 GMT

### Patches

- Bump @rnx-kit/dep-check to v1.5.18 (4123478+tido64@users.noreply.github.com)

## 1.5.17

Thu, 29 Jul 2021 19:42:04 GMT

### Patches

- Bump @rnx-kit/dep-check to v1.5.17 (4123478+tido64@users.noreply.github.com)

## 1.5.16

Mon, 26 Jul 2021 15:59:59 GMT

### Patches

- Add 'core' as an alias for react-native for out-of-tree platform packages that
  have a dependency on `react-native` core code, and not the Android/iOS
  specific bits. Currently, one would have to add a random capability that
  resolves to `react-native`, e.g. `core-android`, despite the capability not
  really being used. (4123478+tido64@users.noreply.github.com)
- Bump @rnx-kit/dep-check to v1.5.16 (4123478+tido64@users.noreply.github.com)

## 1.5.15

Tue, 13 Jul 2021 13:40:11 GMT

### Patches

- bump RNTA to 0.7 (lsciandra@microsoft.com)

## 1.5.14

Mon, 12 Jul 2021 17:30:15 GMT

### Patches

- Bump @rnx-kit/dep-check to v1.5.14 (4123478+tido64@users.noreply.github.com)

## 1.5.13

Mon, 12 Jul 2021 08:34:12 GMT

### Patches

- Added link to documentation in output
  (4123478+tido64@users.noreply.github.com)

## 1.5.12

Mon, 12 Jul 2021 07:51:46 GMT

### Patches

- Bump @rnx-kit/dep-check to v1.5.12 (afoxman@microsoft.com)

## 1.5.11

Fri, 09 Jul 2021 12:17:59 GMT

### Patches

- Bump checkbox and test-app to latest (4123478+tido64@users.noreply.github.com)

## 1.5.10

Thu, 01 Jul 2021 13:59:39 GMT

### Patches

- Bump netinfo to 5.9.10 (4123478+tido64@users.noreply.github.com)

## 1.5.9

Mon, 28 Jun 2021 14:19:44 GMT

### Patches

- Added missing dependency (4123478+tido64@users.noreply.github.com)

## 1.5.8

Fri, 25 Jun 2021 16:53:16 GMT

### Patches

- Bump react-native-test-app to 0.6.3 (4123478+tido64@users.noreply.github.com)

## 1.5.7

Wed, 23 Jun 2021 17:54:11 GMT

### Patches

- Use common console logger (4123478+tido64@users.noreply.github.com)

## 1.5.6

Tue, 22 Jun 2021 15:04:23 GMT

### Patches

- Bumped chalk to 4.1.0, and workspace-tools to 0.16.2
  (4123478+tido64@users.noreply.github.com)

## 1.5.5

Mon, 21 Jun 2021 17:32:05 GMT

### Patches

- Promote @react-native-masked-view/masked-view over
  @react-native-community/masked-view (4123478+tido64@users.noreply.github.com)

## 1.5.4

Mon, 21 Jun 2021 11:43:28 GMT

### Patches

- Warn about renamed packages: `@react-native-community/async-storage` ->
  `@react-native-async-storage/async-storage` and
  `@react-native-community/masked-view` ->
  `@react-native-masked-view/masked-view`
  (4123478+tido64@users.noreply.github.com)

## 1.5.3

Thu, 17 Jun 2021 06:05:20 GMT

### Patches

- Bumped react-native 0.64.1 -> 0.64.2 (4123478+tido64@users.noreply.github.com)

## 1.5.2

Fri, 04 Jun 2021 12:36:37 GMT

### Patches

- Fixed older yargs versions not ignoring flags with default values when looking
  for conflicts (4123478+tido64@users.noreply.github.com)

## 1.5.1

Fri, 04 Jun 2021 09:02:33 GMT

### Patches

- Added --exclude-packages to vigilant mode
  (4123478+tido64@users.noreply.github.com)

## 1.5.0

Wed, 02 Jun 2021 17:08:58 GMT

### Minor changes

- Add --vigilant flag for zero-config mode
  (4123478+tido64@users.noreply.github.com)

## 1.4.2

Thu, 27 May 2021 06:09:59 GMT

### Patches

- Fix 'devOnly' being ignored in custom profiles
  (4123478+tido64@users.noreply.github.com)

## 1.4.1

Wed, 26 May 2021 13:22:22 GMT

### Patches

- Removed core-win32 capability (4123478+tido64@users.noreply.github.com)

## 1.4.0

Wed, 26 May 2021 06:53:03 GMT

### Minor changes

- Added support for custom profiles (4123478+tido64@users.noreply.github.com)

### Patches

- Bump @rnx-kit/config to v0.2.7 (4123478+tido64@users.noreply.github.com)

## 1.3.0

Thu, 20 May 2021 16:06:43 GMT

### Minor changes

- Add support for workspaces (4123478+tido64@users.noreply.github.com)

## 1.2.2

Thu, 20 May 2021 15:24:25 GMT

### Patches

- Bump react-native-test-app to 0.5.9 to address an issue with linters
  complaining about an old version of Dagger being used.
  (4123478+tido64@users.noreply.github.com)

## 1.2.1

Tue, 18 May 2021 09:25:17 GMT

### Patches

- Ignore whitespace differences (4123478+tido64@users.noreply.github.com)

## 1.2.0

Sat, 15 May 2021 09:02:22 GMT

### Minor changes

- Added command for initializing a configuration
  (4123478+tido64@users.noreply.github.com)

## 1.1.10

Sat, 15 May 2021 08:55:08 GMT

### Patches

- Print instructions when changes are needed.
  (4123478+tido64@users.noreply.github.com)

## 1.1.9

Sat, 15 May 2021 08:49:14 GMT

### Patches

- Exclude dev-only capabilities from requirements
  (4123478+tido64@users.noreply.github.com)

## 1.1.8

Wed, 12 May 2021 11:52:17 GMT

### Patches

- Avoid installing unnecessary core capabilities
  (4123478+tido64@users.noreply.github.com)

## 1.1.7

Tue, 11 May 2021 15:41:12 GMT

### Patches

- Bump react-native-test-app for Xcode 12.5 fixes
  (4123478+tido64@users.noreply.github.com)

## 1.1.6

Tue, 11 May 2021 15:28:18 GMT

### Patches

- Allow dev-only dependencies should always be added
  (4123478+tido64@users.noreply.github.com)
- Rollback @react-navigation/native as 5.9.6 doesn't exist
  (4123478+tido64@users.noreply.github.com)

## 1.1.5

Mon, 10 May 2021 21:58:48 GMT

### Patches

- Allow direct dependency on react-native-test-app
  (4123478+tido64@users.noreply.github.com)

## 1.1.4

Mon, 10 May 2021 14:10:30 GMT

### Patches

- Libraries should not re-declare transitive dependencies
  (4123478+tido64@users.noreply.github.com)

## 1.1.3

Sat, 08 May 2021 20:35:26 GMT

### Patches

- Fix a crash in react-native-lazy-index when non-JS files are read
  (4123478+tido64@users.noreply.github.com)

## 1.1.2

Wed, 05 May 2021 21:00:14 GMT

### Patches

- Add preliminary profile for 0.65 (4123478+tido64@users.noreply.github.com)

## 1.1.1

Wed, 05 May 2021 20:55:03 GMT

### Patches

- Bump react-native to address build issues with Xcode 12.5
  (4123478+tido64@users.noreply.github.com)

## 1.1.0

Wed, 05 May 2021 19:51:01 GMT

### Minor changes

- Apply transitive requirements (4123478+tido64@users.noreply.github.com)

### Patches

- Bump @rnx-kit/config to v0.2.6 (4123478+tido64@users.noreply.github.com)

## 1.0.3

Thu, 29 Apr 2021 13:47:02 GMT

### Patches

- Bump react-native to latest 0.63.x (4123478+tido64@users.noreply.github.com)

## 1.0.2

Wed, 28 Apr 2021 16:03:56 GMT

### Patches

- Expose cli for cli related integrations
  (4123478+tido64@users.noreply.github.com)

## 1.0.1

Wed, 28 Apr 2021 15:54:06 GMT

### Patches

- Add 'hermes' capability (4123478+tido64@users.noreply.github.com)

## 1.0.0

Tue, 27 Apr 2021 19:43:40 GMT

### Minor changes

- Initial dependency checker (4123478+tido64@users.noreply.github.com)

### Patches

- Bump @rnx-kit/config to v0.2.4 (4123478+tido64@users.noreply.github.com)
