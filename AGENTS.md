# Tactical Mech Sandbox — AI development instructions

GitHub `main` is canonical. Anthony wants ChatGPT to implement directly in the repository, not Copilot. Preserve the audio-first, keyboard- and screen-reader-accessible design.

## Prime directive — ship a working game

Deliver a stable, accessible, enjoyable playable release before pursuing the complete long-term vision. A feature is not a release requirement merely because it appears in the roadmap. Prioritize recurring meaningful player decisions, actual playtest evidence and the smallest end-to-end gameplay loop over simulation breadth or speculative infrastructure.

- Before any new feature, classify it as release blocker, high-value next slice, post-release improvement, or optional experiment. Compare gameplay value/necessity against implementation, content, accessibility, balancing, state migration, regression and ongoing maintenance costs.
- Explicitly warn Anthony when a proposal threatens release scope, duplicates existing capabilities, or adds complexity disproportionate to its player benefit. Recommend a smaller alternative and defer nonessential work by default. Ask before expanding the agreed release boundary; do not quietly convert brainstorming into implementation.
- Favor existing mechanics/content, small independently testable slices and versioned tactical/strategic handoff. Ship the closed tactical beta independently; do not require the completed strategic layer, advanced voice features or new tactical mechanics before playtesting.
- Treat the first campaign as a thin working contract-to-combat-to-reward-to-upgrade loop, not the full strategic simulation. Build deeper systems only if the basic loop is fun and there is a demonstrated need.
- Preserve accessibility, save integrity, engine authority, regression coverage and clear documentation; these are not optional scope cuts. Do not promise usage savings without evidence. See ROADMAP.md for release gates and relative feature ranking.

## Load context selectively
1. Read [PROJECT_MAP.md](PROJECT_MAP.md) first; check current HEAD and version in `main.js` / `index.html`. Do not assume old chat context is current.
2. Open only the relevant sections of [GAME_DESIGN.md](GAME_DESIGN.md) (rules), [ARCHITECTURE.md](ARCHITECTURE.md) (contracts), and [ROADMAP.md](ROADMAP.md) (status/proposals). Read [CHANGELOG.md](CHANGELOG.md) only for historical investigation. README is player-facing.
3. Find relevant functions and direct callers/tests using targeted search. Read necessary source before editing; expand scope when dependencies or evidence require it. Do not enumerate or download binary audio packs or MP3s as routine context; use their manifest/mapping.
4. Keep task scope narrow. Reuse existing interfaces, IDs, data models and tests; avoid unrelated refactors, duplicate rules, repeated full-repo scans and unnecessary regeneration. Do not sacrifice correctness to reduce tokens.

## Implementation contracts
- Engine is authoritative for rules and seeded RNG; UI/presentation/radio must not change combat results or reveal hidden intel. Browser and headless simulation must share rules. Separate behavior changes from balance experiments.
- Preserve native controls, focus and keyboard behavior, nonvisual equivalents, stable accessible square names, and separate action/cursor announcements. Write screen-reader-friendly instructions. Add a descriptive closing-brace comment after each new closing curly brace where syntactically possible.
- Keep battlefield visible during normal combat on desktop and mobile. Use one active command panel at a time, independent map and panel scrolling, shared high-contrast state overlays, native zoom/pan and cursor-follow navigation. Expanded battlefield is an optional view; command access must restore the dock. Never make map-size limits a substitute for accessible viewport design.
- Distinguish approved mechanics from proposals. Do not silently alter gameplay, data schemas, or storage IDs. Keep changes compatible with saved garage builds and battle reports or document an explicit migration.
- Use focused regression tests first, then broader tests when dependencies warrant; see PROJECT_MAP.md. Test browser/AT/audio behavior when affected, and accurately report anything not tested. Logs or mocked playback do not establish audibility.

## Completion
- Update relevant current-state docs in the same commit as substantive changes; update only affected sections. Maintain the file/function map when responsibilities change; move superseded details and historical experiments to CHANGELOG.md. Don't duplicate detailed mechanics across docs.
- For runtime releases, maintain cache-busting import URLs for changed dependencies, index entrypoint, report version and README link consistently. Documentation-only edits need no runtime version bump.
- Verify diff, tests and branch head before committing; do not overwrite concurrent changes. Report commit, test results, limitations and next steps. Keep summaries concise.

## Development environment
- Read [DEVELOPMENT.md](DEVELOPMENT.md) for setup, test commands, reusable fixtures, and the browser fallback decision tree. Run `npm test` without installing browser dependencies; use `npm run doctor` before troubleshooting browsers.
- Use the pinned Playwright setup first. If unavailable locally, use the explicit Chromium-only command and an approved existing executable; validate Chromium and WebKit separately in PR CI before release. Never substitute Chromium for WebKit, silently skip failures, change tests to pass an incomplete checkout, or claim real assistive-technology coverage from automated tests.
- Prefer deterministic, validated campaign fixtures and shared test helpers over hand-edited saves. Keep live save IDs, schema, and production code untouched by fixture-only work.
