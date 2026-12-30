---
"@rnx-kit/build": minor
---

Validate build inputs and extract the requested platform's artifact directly
under `rnx-build/`. Custom workflows should name the artifact `<platform>-artifact`.
For existing projects, merge changes from the package's `workflows/github.yml`
into `.github/workflows/rnx-build.yml`.
