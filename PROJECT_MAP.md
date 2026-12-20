# Project map

Quick routing index for prototype 0.38.6 (streamlined daily operations overview, December 20, 2026). Start here; read only the relevant files. [Architecture](ARCHITECTURE.md) gives contracts; [game design](GAME_DESIGN.md) gives rules; [roadmap](ROADMAP.md) gives remaining work. For expanded command vocabulary, weapon clarification, and proposed equipment identity/reusable radio acknowledgment design, see [Phase 4 design direction](ARCHITECTURE.md#phase-4-design-direction--proposed-not-implemented); implement only the approved stage. For strategic-layer design and the proposed campaign-to-tactical boundary, read [STRATEGIC_DESIGN.md](STRATEGIC_DESIGN.md) instead of loading unrelated combat implementation. Campaign runtime is isolated from the sandbox. The [approved pilot and mech procurement design](STRATEGIC_DESIGN.md#13-approved-next-campaign-slice--pilot-recruitment-assignments-and-mech-procurement-december-19-2026) is implemented; sections 13–14 include the migration, tactical modifier, payroll and deployment contracts.

| Task | Primary source / entry points | Relevant checks |
|---|---|---|
| Strategic campaign | `campaign.js`: newCampaign, validateCampaign, advanceClock, acceptContract, createBattle, battleResult, settleContract, repairMech, shopChoices, previewPart, purchasePart, equipPart; `campaign-ui.js`: initCampaign (initTabs, renderMissions, showMissionDetails, renderShopChoices); main.js: start/finish/exitMission; campaign-ui.js: campaignCues | campaign.test.mjs, mission-browser.test.mjs |
| Company financial reporting | `finance.js`: newEntry, enrichLedger, validLedger, report, dailyPlan, history; `campaign.js`: post, migrateFinance; `finance-ui.js`: initFinance; [design section 17](STRATEGIC_DESIGN.md#17-company-overview-and-financial-reporting--approved-design-implementation-pending-december-20-2026) | finance.test.mjs, campaign.test.mjs, mission-browser.test.mjs |
| Strategic developer console (developer-only) | [DEVELOPER_COMMANDS.md](DEVELOPER_COMMANDS.md); `developer-console.js`: parseDeveloperCommand, developerHelp, commitDeveloperEdit, undoDeveloperEdit, createDeveloperHistory; `campaign.js`: developerCampaignEdit, missionCatalog; `campaign-ui.js`: native modal and shortcut | developer-console.test.mjs, mission-browser.test.mjs |
| Pilot recruitment/skills and hulls | `personnel.js`: skills, compensation, starterPilots, refreshRecruits, modifier helpers; `campaign.js`: migrateCampaign, hirePilot, dismissPilot, assignPilot, renamePilot, renameMech, mechOffers, purchaseMech, deployable, snapshot; `campaign-ui.js`: renderPersonnel, openRename, renderAssignments, renderProcurement, renderSquad | personnel.test.mjs, campaign.test.mjs, mission-browser.test.mjs |
| Authored missions, factions, objective rules | `authored-missions.js`: factions, authoredMissions, objectiveDescription; `campaign.js`: missionStatus, allContracts, availableContracts, contractById; `engine.js`: objectiveStatus, outcome, objectAt; `scenarios.js`: validateScenario, composeEncounter; `main.js`: context/board/console | campaign.test.mjs, mission-browser.test.mjs |
| Combat, damage, resources, Aim, stance | `engine.js`: createUnit, buildUnit, attackPreview, resolveAction, blastPreview, scatterOptions, resetUnit | engine.test.mjs |
| Movement, LOS, overwatch, undo | `engine.js`: reachable, sightDetails, movementThreat, move, undoMovement, firingPlan | engine.test.mjs, fog.test.mjs |
| Enemy AI and tactical intelligence | `engine.js`: noticesOverwatch, tacticalRoutes, choosePlan, retreatPlan, enemyRound, aimCount, resolveRemainingBattle, forceBattleOutcome; `simulation.js`: simulate/batch | engine.test.mjs, fog.test.mjs, simulate.mjs |
| Fog, scanning, masking/jamming | `engine.js`: detected, knownGame, intelligenceLevel, directContact, endRadarJam, resolveAction; `main.js`: observe, reportObservations, forecast | fog.test.mjs, pilot-radio.test.mjs |
| Parts, weapon stats, loadouts | `equipment.js`: catalog, partById, deriveBuild, presets; `loadout-presets.js`; `loadout-stats.js`: inspectLoadout, loadoutStatRows, partText; `garage.js`: getLoadouts, refreshDeployment | engine.test.mjs, preset-matrix.test.mjs |
| Maps, squads and setup | `scenarios.js`: scenarios, combatants, composeEncounter, validateScenario; `main.js`: encounterConfig, createRoster, start | engine.test.mjs, fog.test.mjs |
| Tactical command registry | tactical-commands.js: commands, resolveShortcut, createCommandDispatcher, keyboardHelpText; main.js: dispatchCommand | tactical-commands.test.mjs, mission-browser.test.mjs |
| Typed command console | tactical-console.js: parseOrder, resolveClarification, orderHelp, createOrderHistory; main.js: syncConsoleLayout, openCommandConsole, consoleContext, submitConsoleOrder, runDeveloperBattle (pending clarification and validated dispatch) | tactical-console.test.mjs (via mission-layout), mission-browser.test.mjs |
| Public contact reports | contact-report.js: contactReport, relativePosition, lineOfSightText; tactical-console.js: parseOrder; main.js: consoleContacts | contact-report.test.mjs (via mission-layout), mission-browser.test.mjs |
| Native voice commands | voice-commands.js: createVoiceController, extractVoiceOrder; main.js: submitConsoleOrder, voicePermitted, voiceBlocked, F8 and Voice toggle; local voice enable/mode preferences | voice-commands.test.mjs, mission-browser.test.mjs (mock recognition), real microphone/AT testing |
| Combat UI and keyboard/accessibility | `main.js`: render, refreshCursor, openActions, activateSquare, cycleCombatant, enterKeyboardMode, fireAt, showPanel, focusControl, revealCursor, setExpanded; `index.html`, `style.css` | browser/NVDA/VoiceOver; engine tests if rules affected |
| Visual overlays and responsive map | `main.js`: render, coveredBy, boardPreference, overwatchWarning; `mission-layout.js`: gridSize, revealOffset, panOffset; `style.css`, `index.html` | mission-layout.test.mjs, mission-browser.test.mjs, fog privacy |
| Sound effects, movement, explosion | `presentation.js`: attackSounds, cueGain, compactEvents, sequentialEvents; `audio.js`: play, playSequence, cueSeconds, duckEffects; `sound-samples.js` | presentation.test.mjs, sound-samples.test.mjs |
| Music and audio settings | `music.js`: createMusic, tracks; `audio-preferences.js`: bindAudioPreferences; `main.js`: syncMusicScreen, activateAudio, applyAudioPreferences; `index.html`: audioSettings | music.test.mjs, mission-browser.test.mjs; actual iOS/desktop audio |
| Pilot radio/dialogue | `pilot-radio.js`: assignPilots, callout, createRadio (submit/select/settle/stop); `main.js`: beginReport, transmit; `presentation.js`: createPresenter | pilot-radio.test.mjs, presentation.test.mjs |
| Combat telemetry | `combat-log.js`: classifyLog, createCombatLog; `main.js`: report, reportObservations; `style.css`, `index.html` | combat-log.test.mjs, mission-browser.test.mjs |
| Narration/phase pacing | `main.js`: stopPhase, skipPhase, announceAction, report; `presentation.js`: createPresenter, sequentialEvents, compactEvents, phaseSummary; `audio.js`: speak, cancelVoice | presentation.test.mjs, pilot-radio.test.mjs; actual speech listening |
| Battle diagnostic export | `main.js`: beginReport, snapshotUnit, exportReport; `engine.js`: resolveAction/onAction; `pilot-radio.js`: record | engine.test.mjs, fog.test.mjs, pilot-radio.test.mjs |
| Balance and simulation | `simulation.js`: assertState, simulate, batch; `simulate.mjs`, `preset-matrix.mjs` | repeat identical seeds; preset-matrix.test.mjs |

## Assets and deployment
- `music/`: streamed MP3 tracks, menu and Steel Front 1; registry in `music.js`. Add new screen entries or track pools without changing combat rules.
- `sounds/`: local MP3 effects. `sound-samples.js` is the cue-to-filename map.
- `pilots/index372.json`: **active** manifest, 1,056 clips, 6 pilots. Entries are arrays of [pack path, byte offset, byte count]. `pilots/index.json` is the older manifest. `pilots/*.bin` contain complete concatenated mono Ogg Vorbis clips; don't read binary packs unless validating/replacing actual assets.
- `index.html` loads `main.js?v=386`; version also appears in the visible header and battle report (0.38.6). Changed imports have their own cache-busting URLs. GitHub Pages serves static files; no npm build or backend.
- `.github/workflows/combat-tests.yml`: Node 22 CI. See below for the complete local test invocation, which also includes pilot radio.

## Test commands
Run from repo root, Node 22+:
```sh
node --experimental-default-type=module --test engine.test.mjs fog.test.mjs preset-matrix.test.mjs presentation.test.mjs sound-samples.test.mjs pilot-radio.test.mjs mission-layout.test.mjs music.test.mjs campaign.test.mjs personnel.test.mjs developer-console.test.mjs finance.test.mjs
node --experimental-default-type=module simulate.mjs 20 first-contact 1
node --experimental-default-type=module --check main.js
```
For a fast targeted check, pass only the affected test file(s). CI includes geometry/panel contract tests and a separate Playwright WebKit/Chromium smoke job on PRs and main. To run locally: `npm install --no-save --no-package-lock playwright@1.62.1`, `npx playwright install chromium webkit`, `node --test mission-browser.test.mjs`. CI includes pilot-radio.test.mjs; still run it explicitly for targeted radio changes. CI also runs nine seeded scenario batches and syntax checks. Mocked tests/headless simulation don't validate actual audio or assistive technology. For balance experiments use matching seeds/configs; see historical results in CHANGELOG.md.


