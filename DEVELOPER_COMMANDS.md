# Strategic developer console — command reference

Available since prototype 0.38.2 while the single compile-time `developerMode` release flag is true. This is a local QA utility, not a player feature or a security boundary for the public prototype. It cannot execute JavaScript, access another origin, download remote patches, or modify the independent sandbox. Do not upload personal data. Setting developerMode false disables the console, including its shortcut and history access. Already committed developer edits remain in that local campaign save. Player renames are available in Personnel and Garage without developer mode. Lookups use current labels; when resolving a mutation, an exact stable ID takes precedence over a matching display name.

## Open, navigate and close

1. Open or create a company in the Strategic command center.
2. Press the backtick key (`), normally directly below Escape on a US keyboard. If single-key shortcuts are disabled, use Ctrl + backtick or activate the native Developer console button. The shortcut deliberately does not intercept typing in another text field or a different modal dialog.
3. A top-anchored native modal opens with focus in the Developer command field. Type a command and press Enter. The input clears. Results are visually logged and announced by an aria-live status; the output region can be focused and reviewed with a screen reader. For a lengthy lookup, the announcement gives the matching count and the complete list remains in the transcript.
4. Up recalls earlier commands; Down recalls later commands and returns to the unfinished draft. The last twenty nonblank submissions (including errors) are saved on this browser/device across refreshes. Tab and Shift+Tab cycle through the modal controls. Escape, backtick or Close console closes it and returns focus to the triggering control.
5. Type `help` for categories or `help all` for the complete built-in reference. On destructive actions, accept or cancel the confirmation dialog. Cancelled and rejected edits leave the save unchanged.

The terminal is strategic only. During an accepted tactical deployment, read-only help/status/lookup is allowed after returning to the command center; mutations and undo are blocked until the deployment is settled or abandoned. The separate existing tactical text-only commands are `autowin`, `autolose`, and `autoresolve`.

## Discover IDs and names

Command keywords are case-insensitive. Entities resolve by unique ID, exact display name, callsign (pilots), or unambiguous partial name. Quoted names are accepted, and multiword names do not generally need quotes. Ambiguous matches return candidate IDs and never guess. Catalog part definitions and installed part instance IDs are distinct. An unknown ID/name returns an error.

| Command | Purpose |
|---|---|
| `lookup missions [query]` | All defined authored missions and existing generated jobs, including hidden missions; show ID and status. |
| `lookup parts [query]` | Catalog part names and definition IDs, with owned spare counts. |
| `lookup installed [query]` | Installed instance IDs and their hull/mounts; can filter by hull, part definition or instance ID. Read-only. |
| `lookup mechs [query]` | Owned hull names, hull IDs, armor and assignments. |
| `lookup packages [query]` | Legal ready-made mech package names and IDs. |
| `lookup pilots [query]` | Employed pilot names, callsigns, IDs, assignment and salary. |
| `lookup recruits [query]` | Current available candidates, IDs, hire fee and salary. |
| `lookup skills [query]` | Skill names and IDs. |
| `status` | Company, credits, clock, deployable hulls, crew, candidate count and pending deployment. |

`list` is an alias for `lookup`. A category accepts singular or plural. For example, `lookup parts laser` distinguishes pulse, heavy and other lasers, and `lookup parts railgun` identifies the canonical part ID.

## Missions

| Command | Effect |
|---|---|
| `reopen mission blackout` | Make Operation Blackout available again. |
| `add mission special-blackout` | Same effect by unique mission ID. |
| `remove mission Operation Blackout` | Hide the mission from the board, without deleting historical records. |
| `add mission main-broken-signal` | Restore or force availability of an existing authored mission, including a locked mission for testing. |
| `complete mission main-first-contract` | Mark an authored mission complete without payment or crew participation; normal prerequisites must be met. |
| `lookup missions` | Lists authored definitions and current generated jobs, with their IDs and status. |
| `remove mission contract-1` | Hide the existing generated job, preserving its slot. Use the actual ID from lookup. |
| `add mission contract-1` | Restore that existing hidden generated job. |
| `refresh jobs` | Replace all three generated job slots with new seeded contracts. Confirm first. |

Current authored IDs:

- `main-first-contract` — First Contract
- `main-broken-signal` — Broken Signal
- `main-hold-the-line` — Hold the Line
- `special-blackout` — Operation Blackout

Reopening removes an ordinary completion flag where safe; if a later completed mission depends on it, a temporary replay override preserves story history. Winning a replay grants ordinary mission payment/bonuses, records the new sortie, and marks the mission complete again. A forced locked-mission victory with an unmet prerequisite is recorded as developer-only completion and does not fabricate prerequisite completions or unlock the story chain. To progress normally, complete the prerequisites or explicitly mark them complete with commands. Hidden definitions remain discoverable. Adding a mission does not create a new narrative/encounter definition; unknown or historical rotated job IDs cannot be recreated arbitrarily. No original payouts, damage, crew records or prior debriefs are reversed by reopening.

## Credits, inventory and owned mechs

| Command | Effect |
|---|---|
| `add credits 4500` | Add 4,500 CR with an itemized developer ledger entry. |
| `remove credits 1000` | Subtract 1,000 CR; negative balance is allowed, with confirmation. |
| `add part railgun` | Grant one railgun to spare inventory. |
| `add part "Railgun" 3` | Grant three spare copies, using a name. |
| `remove part railgun 2` | Remove two spare copies; reject if insufficient. |
| `add mech viper-factory` | Grant a complete, fully armored independent factory package without a pilot. |
| `repair all` | Recover/repair every owned hull for free; reserve pilots are not automatically reassigned. |
| `repair Atlas` | Repair one owned hull by name or ID. |

`give credits` and `give part` are equivalent to `add`. Credit amounts are positive safe whole integers (commas optional). Part quantities default to one and allow up to 1,000 per edit. Removing a part always affects **spares**, not mounted equipment. Use the normal validated Garage refit workflow for installed parts. Explicit mounted IDs are searchable but are not deletable here, avoiding illegal loadouts. Granted mechs use the existing package catalog and fresh stable hull/part instance IDs; they are unassigned. Use `lookup packages` and `lookup mechs` for IDs.

## Personnel and time

| Command | Effect |
|---|---|
| `refresh recruits` | Replace current candidate pool with six new, distinct recruit identities; no time/wages charged and the next regular refresh stays scheduled. |
| `hire recruit <ID or name>` | Hire current candidate into reserve without a hire fee; ordinary future wages apply. |
| `dismiss pilot <ID or name>` | Dismiss employed pilot; their owned hull is retained. |
| `assign pilot Viper to Atlas` | Reassign Viper to the Atlas hull, confirming if it displaces another crew member. |
| `assign pilot Viper to reserve` | Move a pilot to reserve. |
| `set pilot Viper Ballistics 95` | Change skill to a whole rating 1–100. |
| `set pilot pilot-viper Tactical Awareness 80` | Multiword skill name and exact pilot ID. |
| `advance time 24` | Advance 24 strategic hours with ordinary scheduled events; confirm first. Bare values remain hours (1–720). |
| `advance time 15 minutes` | Advance exactly 15 strategic minutes, including any research, production, payroll or recruitment events; confirm first (1–43,200 minutes). |

Skill updates use the ordinary rating and compensation validation. Atlas/Viper starter wages remain fixed; a modified nonstarter's future salary tier/quoted fee updates without changing previous payments. Active deployment snapshots cannot change. Time advancement permits 1–720 hours per command with normal costs.

## Help and recovery

- `help missions`, `help inventory`, `help credits`, `help personnel`, `help console`, `help all`: built-in help.
- `clear`: erase the current console transcript, not history/save.
- `undo`: restore the immediately preceding developer change, after confirmation, provided the saved campaign exactly matches that edit's committed result. It also works across browser refresh. A subsequent ordinary transaction, deployment, or another tab's edit invalidates this undo. A second developer edit replaces the backup; this is a one-level safety mechanism, not a rewindable campaign history.

Every mutation is applied to a validated draft using explicit model operations, not evaluated JavaScript. A before/after backup is written in a separate localStorage key before the authoritative campaign save is written. If backup creation fails, the edit is not applied. Existing save version 2 and storage key are unchanged; optional validated developer mission overrides and recruit generation counters are additive. All normal gameplay rules remain unchanged unless an explicit developer edit changes the local campaign. Invalid commands, invalid save data, stale tabs, insufficient spare count and active deployments are rejected. The console does not export or synchronize any campaign metadata.

