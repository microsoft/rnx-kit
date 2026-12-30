---
"@rnx-kit/build": patch
---

Validate build inputs and extract each platform's artifact into a fresh
`rnx-build/latest` directory. For existing projects, update `.github/workflows/rnx-build.yml`
from the package's `workflows/github.yml` template.
