# CI and Dependabot

## CI

`.github/workflows/ci.yml` runs on every push and pull request. It installs with `--frozen-lockfile`, installs Playwright Chromium, runs `pnpm check:all` and uploads `test-results/` as the `playwright-output` artifact, also when a step fails. It deploys nothing and has only `contents: read`.

## Dependabot reads its config from the default branch

`.github/dependabot.yml` targets `revamp`. It does nothing until the cutover puts it on `master`, the default branch.

GitHub's docs do not say in one sentence that the config is read only from the default branch. What they do say (checked 2026-12-20):

- [Dependabot options reference, `target-branch`](https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuration-options-for-the-dependabot.yml-file#target-branch-): "Only manifest files on the target branch are checked for version updates." and "Options defined for this `package-ecosystem` no longer apply to security updates because security updates always use the default branch for the repository." The section says where manifests are read and where pull requests go, not where the config is read.
- [Configuring Dependabot version updates](https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuring-dependabot-version-updates): "When this file is checked in, Dependabot checks the manifest files on the default branch for outdated dependencies."

Treat the claim as likely but unconfirmed. If Dependabot opens pull requests before the cutover, the claim is wrong: update this file.

## Majors stay manual

Both ecosystems ignore `version-update:semver-major`. Per the `target-branch` section above, that ignore rule does not block security updates, which go to the default branch.
