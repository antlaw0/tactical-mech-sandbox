# Echo Protocol — title screen, game menu and campaign saves

Approved design direction: December 21, 2026. Status: initial implementation candidate (0.39.0), CI verification pending. Baseline: Tactical Mech Sandbox 0.38.14 (main, commit 26deb247de730c1aa5a7d6296ce6c490947a324c). This is a high-value next slice, not a closed tactical beta release gate. It improves access, replayability, save safety and developer testing without introducing new gameplay mechanics or balance changes.

## 1. Main title screen

Use **Echo Protocol: Conflict Reforged** as the player-facing title for this screen; retain the current repository name, deployment URL and existing storage identifiers until a separate rename/migration is explicitly approved. This is a desktop-style PC strategy game screen, not a website navigation page.

- Static placeholder title graphic: bold white ECHO PROTOCOL lettering and an original, cool-looking armored combat mech in a generic sci-fi military setting (e.g., a hangar). No need for final franchise artwork, animation or extra content. Generate artwork only after this documentation step; no asset is created by this decision.
- Keep the title as a real accessible heading, regardless of whether it is also printed in the art. Decorative artwork may be hidden from assistive technology; meaningful content must also be textual. High-contrast controls, visible focus, logical keyboard order, and typical desktop viewport behavior; support small screens, magnification and touch without clipping.
- Reuse current music/audio infrastructure, with an existing appropriate track if available; honor global mute/volume and browser activation restrictions. Future original Artiphysis theme and hangar ambience are optional polish.

Main menu, in order:
1. Continue Campaign — resume the most recently played campaign from its latest valid autosave. Show which company will resume; disable with an explicit explanation when no playable save exists. If recovery is necessary, tell the player and identify the recovery point; do not silently substitute a different campaign.
2. New Campaign — create an independent company without disturbing other saves.
3. Load Campaign — browse all campaigns and their saved snapshots, with import available here.
4. Settings — existing shared audio, accessibility, display and controls preferences.
5. Credits — accessible text credits for development, music, voice and art; use actual attribution only.
6. Developer Sandbox — separate development-only entry, visible only under the existing developer-mode gate; never save its garage or battle progress into a campaign.

No startup Save Game (there is no active session), and no Exit Game button in the browser. Returning to the title screen is an internal screen transition on the same deployment, not navigation to a different origin.

## 2. In-game menu

Available through a consistently located native Game Menu button in strategic and tactical views. The accessible modal includes the active company's name and:
- Resume Game
- Save Game
- Load Game (opens campaign/save selection; supports switching campaigns)
- Settings
- Return to Main Menu

Escape opens the menu when otherwise unhandled. Existing Escape behavior takes priority: dismiss only the top modal; cancel command clarification / leave the command input as currently specified; skip enemy presentation when applicable. Existing tactical keyboard-mode semantics in main.js and shortcut help must be reconciled explicitly, not overridden by a global listener. If Escape is consumed, the native Game Menu button remains reachable. Do not steal focus from text input, developer console, or another modal. Menu open suppresses tactical hotkeys, typed/voice orders, new AI activation and strategic actions/time advances; open at a safe action boundary if an authoritative combat action or enemy presentation is already in progress. No AI action is rerun or undone by menu presentation. Resume returns to the prior mode without recreating the battle. Update control help.

Return to title preserves the latest committed strategic state. When leaving or switching would discard uncommitted tactical progress, warn explicitly that the mission will restart at deployment unless exact tactical saves are supported. Confirm before losing progress; cancel leaves the current state untouched. Failed persistence or mission settlement must never silently exit or load another campaign.

## 3. Campaigns and snapshots

Campaign = an independent company/universe; save = a complete, independent point-in-time snapshot of that campaign. Use permanent unique campaign and save IDs, independent of player-facing names. Duplicate display names may be permitted if distinguishable by ID, date and metadata. Renaming never changes identity or ownership.

Each campaign owns the entire validated existing campaign state: name, credits and ledger/history, owned mechs/loadouts/armor/ammo/spares, pilots/personnel/ratings and assignments, workforce and named specialists, research and prerequisites, manufacturing orders and delivery history, facilities/workers/accrued flows, strategic time and scheduled events, contracts and deterministic seeds, mission completion/history, current deployment, settlement identifiers and report. Future faction, territory and base state is also campaign-local when added. No mutable objects, RNG state, transaction history, active deployment or developer undo stack may leak between campaigns. Keep independent tactical sandbox garage builds and already-global settings separate.

Campaign management uses native accessible tables, not image-dependent cards. Campaign list columns: company name, current game day/time, credits, number of owned mechs, last played timestamp, actions. Metadata must be derived from validated latest save rather than a separate conflicting game state. Row actions: Continue (that campaign's autosave), View Saves, Rename Campaign, Export Campaign, Delete Campaign. Use named actions with campaign context for repeated buttons. Mark corrupt, incompatible or unavailable saves explicitly rather than silently dropping them.

View Saves shows an accessible dialog or equivalent focused screen with each save's name/type, game time, real timestamp and useful metadata. Actions: Load, and for manual saves, rename/delete as appropriate. Keep autosave and protected recovery roles clear; do not permit accidental deletion of all recoverable progress. Campaign deletion requires explicit named confirmation and removes only that campaign's saves; clear or repair the last-played pointer. Return focus to the invoking action or logical next row if the row no longer exists.

## 4. Save behavior

- **Autosave:** one active autosave plus one previous valid recovery autosave per campaign. Save after committed strategic mutations (purchases, hiring, assignments, repairs, inventory, time advance, research, production, facility state, mission acceptance/settlement, developer edits). Keep existing commit-before-presentation semantics and one-time settlement. Do not save drafts, cursor movement or global preferences as campaign transactions. No repetitive spoken autosave announcements.
- **Manual:** unlimited named snapshots subject to actual storage quota; no arbitrary fixed slot count. User may create a new snapshot or explicitly select an existing manual snapshot to overwrite. Confirm the named overwrite. Autosaves never overwrite manual saves.
- **Pre-mission:** one protected latest pre-deployment checkpoint per campaign, before acceptance/deployment changes, so a player can restore the company to the strategic state before launching. Do not overwrite a valid checkpoint until the replacement is validated and persisted. Retain after settlement until a later deployment replaces it; separate from the active autosave and recovery. This is an intentional single-player rewind, not a way to reapply rewards to current history.
- **Loading an earlier snapshot:** replace the active session as a complete snapshot, not a merge of ledgers or equipment. Preserve the prior active autosave as recovery before changing it, leave the source manual/pre-mission snapshot immutable, explain the rewind and confirm when replacing later progress. After success the restored state becomes the campaign's current autosave; subsequent Continue resumes it. Never advance time, grant income, repeat settlement or start a new deployment simply by opening a save.
- **Tactical limitation:** baseline stores an accepted contract and deterministically reconstructs its starting battle; it does not serialize current turns, RNG progress, visibility, temporary effects, AI or presentation. Initial implementation may save strategically only, with mission-start recovery. In active tactical combat, disable Save Game with a clear reason and give an explicit warning before load/return if current battle progress cannot be retained. Continue an accepted mission via the existing strategic resume path and describe this behavior. Exact mid-battle saves require a separate validated versioned engine snapshot, including deterministic continuation and settlement integrity; add them only if a source audit establishes reliable support without scope creep.

## 5. New Campaign

Accessible simple form with required editable mercenary company name and Standard difficulty (the only current setting; no needless selector for one choice). Create and Cancel. Validate/trim the name using existing campaign creation rules. New company uses the current seeded startup rules, not a copy of the active campaign. Assign a new unique ID and fresh independent seed using the existing creation interface; save before entering command center. If creation fails, preserve existing campaigns and provide an actionable error. Starting regions, origins, alternate loadouts, custom difficulty and scenario types are future additions.

## 6. Import/export

Export one selected campaign as a versioned JSON backup containing its metadata and all snapshots (including manual, autosave, recovery and pre-mission as present). The export should be portable and usable for development reproduction; do not include unrelated settings, sandbox saves, browser credentials or other campaigns. Plain JSON only, no executable content.

Import via a native file picker from Load Campaign. Parse and validate format, size, campaign/save IDs and parent relationships; migrate supported old snapshot states via the existing campaign validator/migrator. Reject unsupported future versions, malformed files and failed validation without modifying any existing save. Report the reason accessibly. On ID conflict, default to importing as an independent copy with a new campaign ID and remapped save IDs; never overwrite another campaign silently. Show the imported company and snapshot count before/after commit as appropriate; export and import must round-trip without changes to simulation state.

Browser data is local to an origin/device/profile, may be cleared, and has storage quotas. Query-string cache-busting on the same origin does not require separate campaign storage; changing origin can. Explain backup/restore and avoid implying cloud synchronization.

## 7. Persistence architecture and legacy migration

Maintain existing game rules and engine authority. Separate four concepts:
- Global device settings.
- Campaign registry (IDs, display metadata, current save and last-played reference).
- Campaign snapshot store (immutable named snapshots and committed autosaves/checkpoints).
- Versioned migration/validation and import/export service.

Current source: campaign.js exports campaignKey ('tactical-mech.campaign.v1'), migrateCampaign, validateCampaign, readCampaign and writeCampaign. The latter validates and checks expected raw storage before persisting; campaign-ui.js initCampaign currently reads a single campaign on open, persists before effects/announcements, and checks the raw deployment save before launch. main.js injects a storage adapter; developer-console.js also uses the existing write contract. Retain these validation and conflict guarantees. Add a campaign-scoped adapter/service and explicit session lifecycle rather than duplicating combat or finance rules. Keep existing sandbox garage storage separate. Reset transient UI selections, pending command clarification, console undo/history scoped to campaign, queued game-specific speech and old deployment references when switching; retain global preferences and appropriate future developer sandbox semantics.

Initial implementation uses a single versioned localStorage registry to preserve the synchronous game transaction contract; browser quotas apply, and JSON export provides portability. IndexedDB remains a possible follow-up. Original evaluation criteria: evaluate IndexedDB for atomic multi-record operations and increasing snapshot size versus a small existing-localStorage implementation with explicit transaction/recovery constraints. Do not introduce a backend or parallel competing stores just to ship the title screen. Choose the smallest reliable solution after inspecting callers and test infrastructure. Avoid stale writes between browser tabs: retain expected revision/raw checks or stronger transactional concurrency checks per campaign; one tab must not overwrite a newer save for another tab. On storage denial/quota failure preserve the previous committed state, report failure and recommend exporting/backing up where possible. Do not report success until storage completes.

**Mandatory migration:** automatically promote the original local single-campaign save to the first campaign on the same browser origin. Keep exact original raw storage as recovery (do not delete or overwrite the legacy key during promotion), read a copy through existing migrations/validation, assign a stable campaign ID, write and verify the registry and first autosave, and only then mark migration complete. Make reruns/idempotence and interruption safe: no duplicate first campaign, no mutation of old data, no charges, events, rewards or clock advancement. Preserve accepted deployment state and all previous schema migration messages/cost semantics. A missing legacy save is a genuine empty registry, not an error. An invalid/unreadable legacy save is a recoverable error, not permission to initialize over it; allow retaining/exporting the raw backup and surface recovery guidance. Do not use stale legacy data as a new live campaign after successful promotion. Older versions may not read the new store; document compatibility. Keep original legacy and global key names intact. Future persisted-world and multiplayer modes may use server-authoritative persistence without local rewinds; do not build them now.

## 8. Accessibility and audio feedback

- Use native buttons, forms, semantic tables with headers, native modal dialogs or the established accessible equivalent. Dialog name, purpose and consequences must be read before action; focus contained, background inert, Escape only closes the top dialog, and focus restored to the logical invoker. On screen transitions focus the new main heading or first logical control; never return focus to an element in a hidden screen.
- All actionable controls reachable by keyboard, NVDA and mobile touch; visible focus and readable labels at magnification. No reliance on color, artwork, sounds, hover or mouse.
- Use one appropriate live status announcement for successful save/load/create/import/rename/delete and error messages (avoid duplicate announcements). Confirmations identify named campaign/save, action and resulting loss of progress. Avoid generic unlabeled browser OK/Cancel prompts for new flows.
- Optional female computer voice for Campaign loaded, Campaign saved, New campaign initialized, Returning to main menu, if suitable original recordings exist; reuse existing computer-voice priority/mute pipeline, no duplication of pilot dialogue, no spoken autosave spam. Text status remains authoritative.

## 9. Implementation order and acceptance criteria

Documentation only for this update; no source, runtime version, URL, title asset or audio change. Then implement a small vertical slice with existing code/tests, sequencing work to keep every change testable:
1. Persistence/lifecycle: audit all storage callers, add scoped repository/registry with validation and migration; independent New/Continue/Load and legacy promotion. Write deterministic tests before changing startup routing.
2. Main and in-game screens: accessible title/menu, campaign and save tables, existing settings, sandbox gate, modal focus, safe tactical Escape behavior. Include placeholder art in the implementation/polish step, not as a gate to functioning menus.
3. Named snapshots, autosave/recovery, pre-mission checkpoints, import/export and failure paths; ship together as the agreed first menu release once acceptance checks pass. Add small audio/credits polish if assets exist. No change to mechanics or balance.

Regression checks:
- Existing single save upgrades with identical gameplay payload after supported migrations; repeat reload or failed/interrupted migration creates no duplicates and retains the source backup. Empty and corrupt saves are distinct; old and new snapshot formats are validated.
- Create campaigns A and B, alter credits, roster, parts, research/workforce, construction and time independently, switch repeatedly, reload and continue most recently played. Rename/delete only selected campaign. Sandbox and global options unchanged; developer edits/undo cannot cross campaigns.
- Autosave rotates valid recovery without overwriting manual/pre-mission snapshots; manual overwrite/delete confirmed; old snapshot reload preserves source and leaves prior autosave recoverable. Invalid/quota/conflicting writes preserve committed progress. Import/export round-trip all saves and handle collision, invalid/unsupported files and storage errors without loss.
- Accept, resume, complete, abandon, return to title and reload a mission; verify single settlement and time/ledger consequences, no free duplicated rewards, no tactical restart without disclosed consequences; save/load while modal open or enemy presentation in flight respects safe boundary.
- Keyboard, native focus, Escape hierarchy, focus restoration, accessible names/table headers/live status and error paths in Chromium and WebKit browser tests; manual NVDA/VoiceOver, touch, magnification and audibility checks are still required. Existing npm test and browser/CI instructions in DEVELOPMENT.md and PROJECT_MAP.md apply; do not claim actual AT or audio coverage from automation.
- Verify current player-facing README/help, project map, architecture and changelog at runtime release; update cache-busting/version consistently then, not in this documentation-only change.

## 10. Deferred scope

Cloud saves/accounts, online multiplayer/authoritative persistent world, offline progression, Ironman/save-policy enforcement, rich difficulty/campaign creation choices, animated title backgrounds, final franchise art, new music production, and exact mid-battle serialization if not already supportable. These are not prerequisites to a polished accessible main menu. Strategic time remains player-controlled; tactical combat remains the primary gameplay focus.
