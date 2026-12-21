# Development workflow

Node 22 or newer. The game remains static browser JavaScript with no build step or runtime npm dependencies. Playwright is the only development dependency, pinned to the existing 1.62.1 release; setup intentionally retains the previous no-lockfile installation method.

## Start here

1. Verify branch, clean state, and current remote HEAD. Read AGENTS.md and PROJECT_MAP.md.
2. Run `npm test` (no browser downloads or npm dependencies). Run a targeted file with `node --test strategic-time.test.mjs`, for example.
3. For browser work, run `npm run setup`, then `npm run setup:browsers`. On a fresh Linux machine with permission to install OS dependencies: `npx --no-install playwright install --with-deps chromium webkit`.
4. Run `npm run doctor`. It checks Node, mapped sound files, discovered tests, explicit/system browser paths, and actual browser launches. Nonzero exit means at least one check is unavailable.
5. Run `npm run test:all` for unit, syntax, all nine seeded simulation batches, and both browser families. Individual commands are `npm run test:syntax`, `npm run test:simulation`, and `npm run test:browser`.

## Browser failure decision tree

- Default is the Playwright-provided Chromium and WebKit. Do not repeatedly download browsers into a restricted temporary environment.
- If Chromium cannot launch outside CI, the shared helper tries installed Chromium/Chrome/Edge executables on PATH (and common Windows/macOS locations). It reports every failed candidate and the successful fallback.
- For an existing, trusted Chromium binary, override explicitly. PowerShell: `$env:CHROMIUM_PATH = 'C:\Path\To\chrome.exe'`; Bash: `CHROMIUM_PATH=/path/to/chromium npm run test:browser:chromium`. An invalid explicit path fails; it never silently falls back.
- `npm run test:browser:chromium` and `npm run test:browser:webkit` run only the selected browser family and explicitly report excluded tests. Never treat these as a full browser pass. The full command fails if either required browser cannot launch.
- CI runs both browser families independently with the pinned Playwright engines, and runs on PRs, main and manual dispatch. Use a feature branch/PR when a temporary session cannot run WebKit or download packages. Inspect each job's actual result before publishing; a local alternate Chromium is supplementary, not equivalent to CI.
- If files are missing, check checkout completeness against the canonical repository. Never fabricate audio assets or weaken integrity checks to pass a test.

## Test fixtures

Use `tools/campaign-fixtures.mjs` for seeded staffed companies, completed research/blueprints and isolated storage. `manufacturingReady(name, seed)` funds and completes prerequisite research with actual rules; `campaignStorage(state)` writes via the real save API. Build other scenarios from these public operations where practical. Keep historical save migration fixtures in their existing tests; never normalize away legacy fields before testing migration. Browser tests use isolated contexts and a fake test origin routed to the actual checkout, not a player's localStorage.

## Accessibility verification

Existing browser coverage includes responsive geometry, keyboard navigation, tabs, modal focus/return, accessible labels and live feedback, voice recognition doubles, and save/reload. These are behavioral regression checks, not an exhaustive accessibility audit. Real screen-reader (NVDA/JAWS/VoiceOver), microphone, audio and mobile device checks remain manual. No extra axe dependency is introduced in this slice; add targeted checks only with a demonstrated coverage gap.

Before publishing, inspect the diff, preserve tactical/strategic rules and save formats, and report full/partial checks accurately. Do not make unrelated gameplay or runtime version changes for infrastructure-only work.
