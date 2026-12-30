import { origin } from "@origin/ci";

origin({
  on: { pull_request: true, push: { branches: ["main"] } },
  jobs: {
    test: {
      image: "python:3.12",
      steps: [
        "python -m pip install -r requirements-dev.txt",
        "python tools/lint.py",
        "python -m pytest -q",
        "python tests/smoke_boot.py",
        "python tools/forbidden_words.py",
      ],
    },
    maps: {
      image: "node:22",
      steps: [
        "node tests/nav.test.js",
        "node tests/build_phases.test.js",
        "node tests/sky.test.js",
        "node tests/city.test.js",
        "node tests/office.test.js",
        "node tests/conquest.test.js",
        "node tests/street.test.js",
        "node --check maps/street/street.js",
        "node --check maps/pixel-office/office_pixel.js",
        "node --check web/app.js",
      ],
    },
    secrets: {
      image: "python:3.12",
      egress: { allow: ["github.com", "objects.githubusercontent.com", "release-assets.githubusercontent.com"] },
      steps: [
        "python -c \"import tarfile, urllib.request; urllib.request.urlretrieve('https://github.com/gitleaks/gitleaks/releases/download/v8.21.2/gitleaks_8.21.2_linux_x64.tar.gz', 'gitleaks.tgz'); tarfile.open('gitleaks.tgz').extract('gitleaks')\"",
        "./gitleaks detect --source . --no-git --redact",
      ],
    },
  },
});
