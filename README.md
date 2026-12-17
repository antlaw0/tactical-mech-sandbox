# Tactical Mech Sandbox

Audio-first, accessible turn-based tactical combat. Current prototype: 0.36.1.

[Launch current playtest](https://antlaw0.github.io/tactical-mech-sandbox/?v=361)

## Pilot radio

Confirmed kills always pass the probability check, including observed kills in fog. Hidden damage cannot trigger a confirmation. The exported battle report includes a radio array with round, action number when applicable, speaker, pilot, trigger, clip key, probability, roll, playback state and reason. Null means the decision did not reach that stage. Playing indicates Web Audio started the source. Completed indicates it ended normally. Neither confirms hardware volume. Only the latest export reflects subsequent playback changes.

Toggle Pilot radio or adjust Pilot volume in Audio settings. Friendly Atlas and Viper get matching voices when available. Other seats draw distinct remaining pilots per deployment. One successful move gets a single 10% roll per square actually travelled (capped at 100%). Overwatch reactions compete with that acknowledgment. Pilot reports follow individual attacks during enemy playback. Skip cancels outstanding phase audio. Instant mode keeps its immediate summary and plays combat reports with the effects. Protected reports for critical hits, critical armor and destruction bypass chatter cooldowns. A lethal hit uses a destruction line, and a critical armor crossing uses an armor warning. Always announce pilot hits and misses is on by default. Turn it off in Audio settings for 50% hit and 60% miss chances. Confirmed destruction has its own mechanical breakup cue after weapon impact, including artillery. Heavy damage has a 75% chance. Effects fade to 35% of the configured level during pilot speech. Computer narration waits for the transmission to finish. Combat rolls, mechanical steps and accessibility announcements are independent.

Selection pauses 550 ms before a 24% chance to acknowledge. A fatal hit can trigger a final transmission or one surviving pilot’s reaction. Fog contact calls use public reports only.

The 816 mono Vorbis clips include both squelch sounds. Each entry in pilots/index351.json identifies a pack, byte offset and byte count. Packs contain consecutive complete OGG files, fetched only when needed. Avoid caching more than eight compressed packs.

## Tactical overlays

Press G on a square or in keyboard battlefield mode to toggle tile coordinates. Open Menu for the same control, a blinking cursor toggle and Battlefield symbols. Both preferences persist locally. T still opens targeting.

## Full-window battlefield

On desktop the battlefield fills the browser viewport. Use Menu in the top-left corner or scroll down for mission controls. Return to last square or press Alt+Shift+G for keyboard battlefield mode. Narrow screens keep controls below the map in a separate scrolling region.

## Tactical intelligence

Each occupied enemy slot has a tactical intelligence selector. Default levels are Brawler 1, Reaper 2, Atlas and Viper 3, Titan 4 and Wraith 5. Each level adds 20 percentage points of overwatch awareness, from 20% to 100%. Restore default combatants resets overrides. Battle reports record tacticalIntelligence per unit.

One deterministic roll per mech per round controls whether it accounts for known overwatch during planning. Hidden contacts and unidentified radar blips cannot contribute. Movement still triggers eligible reactions even when the planner overlooked them. A committed move continues if a hidden unit is discovered along the way.

Routes are scored using movement cost, expected damage after passive evasion and resistance, remaining armor, overlapping reactions and role. Assault units accept more exposure. Snipers avoid it. Healthy defenders give extra weight to shielding a weaker ally who acts later. A watcher contributes once per route. Safer detours consume actual movement points.

## Canonical project documentation

- [GAME_DESIGN.md](GAME_DESIGN.md): current rules and established design decisions.
- [ARCHITECTURE.md](ARCHITECTURE.md): implementation map, accessibility contracts, testing and development workflow.
- [ROADMAP.md](ROADMAP.md): completed milestones, next priorities, proposals and verification backlog.

Read these documents and relevant source at the start of each development session. Update them with every substantive release, distinguishing implemented rules from proposals and actual tests from pending verification. The sections below are a historical development log; older mechanics and milestones may have been superseded. For current rules, use GAME_DESIGN.md and current source.

## Combat foundation

- engine.js owns unit creation, movement, line of sight, attack previews, action resolution, seeded randomness and AI.
- createUnit defines per-unit maximum AP/MP, equipped weapon IDs, accuracy/evasion modifiers, damage resistances and controller/profile metadata.
- attackPreview is the shared authority for legal attacks, reasons, cost, hit probability and damage. resolveAction returns structured results for movement and attacks.
- All teams use the same rules; starting builds now derive AP, MP, armor and mounted weapon instances from equipment.
- Cover is physical: scrap barricades are low cover, concrete barriers and rocks are full cover. Low cover halves accuracy per intervening square; full cover blocks fire. No adjacent bonus or direct-hit damage penalty.
- AI evaluates legal firing positions and targets using expected damage, kill potential, exposure, movement cost, cover and profile-specific range preferences. Scout, defender and sniper profiles are provisional weights.
- main.js owns the accessible UI, cursor, contextual menus, ARIA announcements and sound dispatch. Do not duplicate combat rules here.
- audio.js plays local MP3 effects from sounds/ through Web Audio and synthesizes fallback cues. sound-samples.js maps recordings to game events.
- No fog of war, heat, shields or active reactions yet.

## Testing

Use Node.js 22 or newer:
`node --experimental-default-type=module engine.test.mjs`

## Next milestone

Garage playtesting, balance and selectable scenarios.

## Equipment foundation (0.14)

- equipment.js defines the 30-part catalog, nine slots, unique mounted instances, required slots, multi-slot validation and preset builds.
- All parts contribute armor and dry weight once; weight above 100% reduces movement by tiers and above 200% prevents deployment.
- Base AP 6 plus part modifiers. MP derived from mobility and total dry weight. RP base 1 is reserved for later reactions.
- Weapon definitions contain future energy, ammunition and reload parameters; these resources are enforced in 0.15.
- Reactor capacity, regeneration and ammo storage are enforced in 0.15.
- Atlas, Viper, Reaper, Titan and Wraith use distinct builds. Weapon instances have slot-qualified names and IDs.
- LOS corner rules revised in 0.15.

## Range accuracy (0.14.1)

Weapon-specific falloff is subtracted from base accuracy for each Manhattan-distance square beyond minimum legal range. Cover, accuracy and evasion modifiers still apply. Pre-cover chance is clamped to 5–98 percent; low-cover multipliers apply afterward. Maximum and minimum range remain hard limits. AI and UI use the same preview. Values are provisional.

## Combat resources (0.15)

- Energy starts full and regenerates at the start of each team's phase; attacks consume energy even when they miss.
- Four reserve ammo pools (light/heavy/missile/artillery), separate magazines by weapon instance. Ammo weights .1/.4/2/4 and reserve storage costs 1/2/5/10 respectively.
- Reload transfers reserve ammunition to a magazine, up to capacity, spending weapon-specific AP. Loaded ammunition occupies weapon magazine space, not reserve storage.
- All ammunition contributes to weight. Maximum MP changes when weight changes, but remaining MP is not replenished until the next phase.
- Initial mission reserves: Atlas 6 heavy and 3 missile; Viper 12 light; Reaper 15 light; Titan 10 heavy and 5 missile; Wraith 4 heavy and 1 missile. All magazines start full. These are provisional.
- Superseded in 0.15.1: isolated corner grazes have no effect, two full-cover objects sealing a corner block fire.
- AI checks resource availability and reloads when no legal attack is available. Reload planning and energy conservation heuristics remain basic.
- Reload through active friendly mech actions or L in keyboard battlefield mode. Existing controls retained.

## Terrain and splash (0.15.1)

- Weapons can target enemies, empty squares and terrain; direct attacks against friendly mechs are not allowed. Terrain is not destructible yet.
- Missile radius 1, heavy artillery radius 2, light rocket radius 0. Manhattan radius, damage multiplied by .5 per square from impact. Blast damage applies to all living mechs, including shooter and allies.
- Blast lines ignore intervening mechs, but full cover blocks them and low cover halves damage per crossed tile. A low-cover impact absorbs half of outward blast damage. Full-cover impacts only propagate toward the attacker's side.
- Explosive misses caused by cover can impact a crossed low barrier. Other misses scatter to a legal cardinal neighbor of the intended square, or leave the battlefield when none exists.
- AI evaluates nearby empty/terrain impact squares and direct targets, weighting friendly damage negatively. Scores use intended-impact probability, not full scatter expectation.
- T in battlefield mode opens targeting actions for the cursor. Mobile Targeting mode toggle changes square activation; firing resets it. Menus announce intended splash effects and friendly-fire warnings.
- Garage implemented in 0.16.

## Garage (0.16)

- Main menu offers Enter garage and Start playtest. Both friendly loadouts are independently editable and auto-saved in browser localStorage under tactical-mech-sandbox.garage.v1.
- Named individual mech loadouts are reusable on either friendly mech; save, load, delete and factory reset controls are available. Equipping a multi-slot item replaces all conflicting items, announced in preview. Replacement magazines default full; reserves are retained and editable.
- Garage previews loaded weight, reserve storage, armor, AP/MP, energy, regeneration and deployment errors. Invalid drafts can be saved but cannot deploy.
- Every new battle reconstructs units from copies of the active configurations; damage and resource consumption never modify the garage. Restart repeats the same builds. Mission controls allow returning to garage or main menu.
- Storage is browser/device/origin specific, not cloud synchronized. Storage errors are reported; session edits remain usable.

## Tactical awareness (0.16.1)

- D assesses the active mech at the cursor without changing battle state or using RNG. Enumerates hostile movement, legal direct and splash targets, refreshed AP/energy and optional reload-before-fire. Reports the strongest repeated single-weapon attack sequence per enemy, summed expected damage relative to current armor. Not a prediction of actual AI decisions; scatter, mixed weapon sequences and coordinated enemy movement are excluded.
- U reverses the latest successful friendly movement globally, restoring position and MP. Successful attacks/reloads and ending the turn clear history. Rejected actions do not. Matching mobile buttons are available in mission controls.
- No changes to combat balance or garage storage format.

## Automated battle simulation

Run `node --experimental-default-type=module simulate.mjs 100 scrap-yard 1` with Node 22. Scenarios: scrap-yard (2v3), duel (Atlas vs Titan), skirmish (2v2). Arguments are battle count, scenario, starting seed; add --trace to include chronological action logs and per-battle results. Both teams use engine choosePlan and resolveAction. Programmatic batch options include custom loadouts, alternate planners by team and maximum rounds (default 30). Timeouts are counted as draws and separately reported. CI runs 20 battles per scenario after regression tests. This simulator is headless and does not validate screen-reader interaction.

## Scenario architecture (0.17)

- `scenarios.js` defines dimensions, terrain, deployment positions, teams, build presets and descriptions for eight scenarios. Both manual playtests and automated simulation use `newGame(seed, loadouts, scenario)`.
- Main menu provides a scenario selector. Duel and mirror require only Atlas. Mirror copies the current Atlas build. Other scenarios deploy Atlas and Viper. Existing garage storage remains unchanged.
- Runtime terrain and bounds are taken from each game instance; legacy helper calls without a game retain Scrap Yard defaults.
- Current objective is elimination in every scenario. Survival, three-member friendly squads and player-facing custom scenario construction remain future work.
- AI includes scatter-aware scoring and end-of-activation repositioning; baseline scoring and simulation retreat toggles remain available.
- CI covers all eight scenarios with 20 seeded battles each. Browser and assistive technology behavior still require manual validation.

## Expanded equipment (0.18)

- 58 parts, including 19 weapons. Existing IDs, presets and storage format unchanged. Added 11 structural parts, 10 weapons and 7 passive utilities.
- Penetration reduces effective resistance multiplicatively, not cover. Railgun .75, siege cannon .40. Plasma and grenade weapons use existing splash/scatter rules. Grenades use artillery ammo; hover and quadruped use ordinary movement.
- Seven experimental Atlas builds tested across duel, scrap-yard and siege (10 seeds per scenario each): rail 20/30 wins, plasma 9/30, mobile 19/30, siege 23/30, guided 23/30, rotary 15/30, heavy laser 15/30. Provisional build-level results, not isolated weapon comparisons. No active utility, indirect fire or status effects yet.

## Battle diagnostics (0.18.1)

Copy battle report exports compact JSON containing scenario, seed, deployed equipment and initial/final stats, chronological full messages, action probabilities, rolls, impact, and before/after resources for actors, targets and changed units. Show battle report provides a manual copy fallback. The visible log is abbreviated; spoken action feedback retains detail. Reports are session-only and replaced on restart. No personal data or localStorage library is exported. Aim, brace and overwatch are not implemented yet.

## Reaction reliability (0.20.1)

- Reserved reaction attacks no longer temporarily mutate AP or accuracy. RP and ammunition are consumed only on a legal reaction; diagnostic snapshots record actual resources.
- Headless simulator uses action observer for direct and reaction damage attribution, validates RP and total armor loss, supports per-team `overwatch` toggles, and reports reservations, reaction attacks, hits, damage and guided attacks.
- 160 seeded battles across eight scenarios completed without timeout or damage-accounting discrepancies. Overwatch was exercised in mirror duels; broader tactical AI improvements remain future work.
- Regression tests cover lethal movement interruption, undo lockout, RP/AP accounting, guided routing and enclosed targets.

## Active utilities and accessible garage (0.21)

- Repair module: hand, 3 AP, 15 Energy, 20 Armor to self or adjacent ally, two uses per mission. Shield generator: shoulder, 2 AP, 20 Energy, 25 shield, three uses, expires on own reset. Emergency capacitor: shoulder, 2 AP, restores up to 30 Energy, two uses. No resurrection or permanent resource changes; shields absorb post-resistance damage.
- Q or active utility button opens target/module actions. Active mech context menu also lists utilities. Reports include uses and shield state. Garage summary and comparison use individual block lines.
- Initial AI uses utilities after offensive actions and retreat; not a dedicated support planner. 160 custom Atlas utility-build simulations, four mirror timeouts, no detected resource or damage accounting violations. Other planned utility effects remain deferred.

## Part descriptions (0.21.1)

All 61 catalog entries have concise tactical descriptions covering strengths and trade-offs. The garage announces only the selected description on selection changes; detailed statistics and comparisons remain separately readable without a long automatic announcement. Corrected the shield regression expectation (seven damage against an unresistant target). No equipment balance changes.

## Custom encounters (0.22)

17 named battlefield configurations, independent friendly/enemy rosters of one to five combatants, repeated templates allowed. Atlas and Viper use current garage builds on either team; other templates use presets. Map selection preserves roster; default roster button restores map defaults. Extra combatants occupy open cells near their team's original deployment anchors. Restart retains encounter. Garage live description includes part name first.

## Enemy phase audio (0.23)

Cinematic (default), Instant summary, Tactical voice and Detailed narration modes. Combat resolution remains synchronous; the independent presentation queue can be canceled with Escape in battlefield keyboard mode or Skip enemy presentation. Full action diagnostics are retained. Browser speech synthesis is optional, with screen-reader summary fallback. The optional voice asset map in audio.js accepts event keys and relative recording URLs; no recordings are bundled. Cinematic sound montage is capped at 18 events. In this historical release, user commands could cancel playback. Browser-specific speech and assistive-technology behavior requires manual testing.

## Sequential Tactical audio (0.23.1)

Default enemy presentation plays individual movement steps, chassis-specific cues, weapon-specific synthesis, concise action speech and severity-specific impacts. Nested reaction records are interleaved at their actual trigger coordinates without changing combat state or diagnostic data. Normal speech and effect pacing are defaults. Instant, Cinematic and Detailed modes remain available. Audio quality and screen-reader interaction require manual listening tests.

## 0.24 Damage specialization

Fortified core: kinetic resistance 30%, explosive resistance 10%, energy vulnerability 10%. Armored head and reinforced arms each add 10% kinetic resistance. Insulated core: 30% energy resistance, 10% kinetic vulnerability. Blast-resistant core: 30% explosive resistance, 5% energy vulnerability. Ceramic and blast plating provide 20% resistance to their respective types. Combined resistance capped at 75%, vulnerability at 50%. Penetration reduces positive resistance only. Siege cannon damage 55, penetration 60%; all resource costs unchanged. Garage and battlefield inspection expose damage profiles; attack previews show effective resistance. Sequential Tactical remains default. Accuracy, stances, critical hits and utility limits unchanged.

## 0.25 Accuracy and continuous energy shields

Weapon accuracy is now weapon-specific (70–90% base), maximum pre-cover hit chance 95%, Aim bonuses 10/15/17.5 percentage points cumulative. AI considers marginal accuracy improvement and preserves defensive AP in some situations. Shield points removed: compact hand and heavy shoulder energy shields activate for 1 AP and 10/18 Energy, then cost the same Energy at each own turn reset after regeneration; insufficient upkeep disables them. Only one active energy shield per mech; off is free. Physical hand/shoulder shields grant passive Armor and resistance. Resistance caps and penetration apply to combined active resistance. Existing shield-generator IDs remain compatible. Sequential Tactical remains unchanged. Repair balance remains pending.

## 0.25.1 Target navigation

E selects nearest living enemy relative to active friendly mech. Alt+E and Alt+Shift+E cycle strictly unobstructed targets (no full or low cover or intervening mechs). Ctrl+E and Ctrl+Shift+E cycle all living enemies by Manhattan distance. Buttons provide equivalent forward selection. Target announcement includes resistance profile, range, line of sight, available weapons, predicted damage and accuracy. Selection consumes no AP or MP.

## 0.25.2 Friendly and enemy navigation

F/E selects nearest other friendly/enemy. Alt+F/E cycles units in line of sight, including low cover; Ctrl+F/E cycles all by distance. Add Shift to Alt or Ctrl for reverse cycling. Friendly cycling commands selected mech and retains original reference during consecutive cycling to avoid bouncing. Low cover still halves hit probability per intervening tile.

## 0.26.1 Garage part previews

In Compatible equipment, each option includes the part stats and projected loaded mech weight. The preview accounts for replaced mounts, starting magazines and reserve ammo. Equip selected part applies the preview.

## 0.26 Stability, Agility, and Evade

Press B to Brace or V to Evade in keyboard battlefield mode. Both cost 2 AP and are available in the active mech's action menu. Mobility equipment determines Brace damage reduction and the active Evade bonus. Passive evasion is capped at 10 percentage points and combined evasion at 35. The garage lists each build's defensive stats.

## 0.25.3 Accessibility correction

Standalone modifier keys (including Control used to stop NVDA speech) no longer cancel enemy presentation. Escape explicitly skips the presentation; normal gameplay commands could still interrupt it in 0.25.3. Friendly navigation and tactical/full battlefield square announcements include current and maximum Energy. No combat rules changed.

Heavy Artillery (4–10 squares, two shoulders) and the Grenade Launcher (2–4 squares, one hand) use indirect fire. Shots and scatter can cross obstacles. Cover still affects blast damage from the impact square. Normal and Overwatch shots share trajectory rules. Line-of-sight navigation still reports actual sight.

## 0.27 Critical hits

Critical chance is conditional on a hit. Most weapons start at 5% for 1.5× damage. Autocannon, rotary cannon, and siege cannon start at 10% for 1.5×. Sniper rifle and railgun start at 15% for 1.75×. The damage multiplier applies before resistance and Brace. Splash, scatter and ground-targeted attacks deal ordinary damage. The directly targeted mech can take critical damage from a direct explosive hit.

## 0.28 AI reloading

The AI can reload an empty weapon while another is usable when it can preserve its current firing potential and improve its next-turn options.

## 0.29 Preset catalog and matchup testing

In the garage, choose a **Loadout preset to preview**. Browse its equipped parts by mount, starting magazines and reserves, and derived mech statistics. Use **Load preset onto selected mech** to apply it. **Export my Atlas and Viper loadouts** downloads both current drafts and all named saves as JSON.

Run the built-in matrix with Node 22 or later. It compares four friendly squads against two opposing rosters on three maps, using 20 identical seeds per matchup.

```sh
node preset-matrix.mjs
node preset-matrix.mjs --list
node preset-matrix.mjs --list tactical-mech-garage.json
node preset-matrix.mjs my-matrix.json tactical-mech-garage.json
```

A custom matrix JSON can select independent presets for each squad position. Each named friendly squad faces every named enemy squad on every map. Use `null` for a side's map-default roster, `current:atlas` or `current:viper` for exported drafts, and `saved:1`, `saved:2`, and so on for named saves in the export. The list command prints those IDs with their saved names. Older saved presets without a source use the Atlas combatant template in simulations and retain their exact equipment.

```json
{
  "maps": ["scrap-yard", "duel"],
  "friendly": {
    "Artillery with my Viper": ["atlas-artillery", "current:viper"],
    "Shield with field support": ["atlas-bulwark", "viper-support"]
  },
  "enemy": {
    "Factory pair": ["atlas-factory", "viper-factory"],
    "Map defaults": null
  },
  "count": 20,
  "seed": 1
}
```

Each output line reports the map, both named squads and their preset IDs, seeds, wins, timeouts, and aggregate combat diagnostics. A timeout means the simulation reached its 30-round cap without a victor.


## 0.30 First Contact

Start a playtest on First Contact, the default map. Other maps use full visibility. The default squad begins with zero enemy contacts. Use E for the nearest detected enemy, Alt+E for direct observation from the current mech, Ctrl+E to cycle all live contacts and F to command your squad. Scan battlefield lists current and last known contacts. The combat log and enemy narration follow what your squad observed. Diagnostic exports include hidden state for analysis.

In 0.30.2, reachable square announcements identify detected Overwatch coverage and earlier reaction triggers on the movement route. Sequential Tactical uses short action speech, with weapon, hit and destruction cues.

Version 0.30.3 adds N in battlefield keyboard mode for Scan nearby terrain. Enemy narration continues during ordinary navigation and ends on explicit skip, a new enemy phase, mission restart or exit, or disabling the assistant voice.

## 0.31 Radar, masking and jamming

First Contact has three information levels. Passive radar shows a numbered contact and its square. Direct sight identifies the mech and shows Armor. An Advanced radar module or a targeted active scan unlocks resistances and attack forecasts. Open Utilities with Q or open the selected enemy's actions to scan. Scanning costs 2 AP and 12 Energy with an eight-square range and requires a squad contact.

Signature masking blocks passive radar, including advanced radar. A detected enemy within six squares can be jammed for 2 AP and 12 Energy with a Targeted jammer. The target keeps direct sight and squad-shared contacts. Radar returns after its side's next turn. The garage offers all three shoulder modules. Default First Contact enemies include a masked Reaper and a Wraith with a jammer.

Version 0.31.1 asks for confirmation before a manually fired explosive shot when its intended impact, scatter, or a cover impact could hurt a friendly mech. Cancel shot is focused first.

Version 0.31.2 starts arrow-key exploration from the commanded mech after an E or F shortcut, including the Alt and Ctrl variants. The first arrow key explores one square in its direction.

Version 0.32.0 adds movement planning. In battlefield mode, select an enemy with E, explore a destination with arrows and press P for a weapon and blast preview. Home then P checks the current position. T opens targeting on any square. U reverses one safe movement command per press, including in First Contact.

## 0.33.0 melee practice

Choose Close Quarters, then Restore selected map default combatants, then Start playtest. With Alt+Shift+G, press Home, Right three times, then P. Enter moves to D5. Right once and T opens strikes against D6. U works until the attack commits. Use the Brawler preset on either team or mount melee parts on Atlas and Viper in the garage. Your saved builds are preserved.

## Assistant speech in 0.33.1

Assistant speech rate defaults to 1.8 times normal. Choose a rate from 1 to 3 in Audio settings. The browser remembers your selection when local storage is available. Effects presentation speed is independent.

## 0.33.2 tactical controls

Press S for AP and status. A adds one Aim level. Use the same mount and target for repeated aimed attacks. P and T report estimated or analyzed hit chances and critical chance on hit. Switching between Brace, Evade and Overwatch requires confirmation.
