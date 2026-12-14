# Tactical Mech Sandbox — game design
Current baseline: 0.31.1, December 8, 2026. Implemented rules below are authoritative design intent for this baseline; the current engine and catalog determine exact runtime behavior. Proposed features are in ROADMAP.md.

## Vision
Audio-first, screen-reader-accessible, turn-based tactical mech RPG inspired by XCOM-style positional combat and modular Armored Core-style construction. Meaningful equipment tradeoffs, not a universally superior build. Hear the battle; inspect exact statistics when needed. Longer-term ambition is persistent asynchronous multiplayer; current game is a local single-player sandbox.

## Encounter and activation
- Elimination objective. Player commands all friendly mechs; AI commands enemies. Both obey shared combat rules.
- Team phases: player can distribute actions and movement among surviving friendlies, then explicitly ends round. Enemies activate individually. After enemy phase, surviving friendlies reset and round increments. No CTB or alternating activation system yet.
- 17 maps, independent rosters of 1–5 units per team, repeated templates allowed. Atlas and Viper use garage loadouts on either side; Reaper, Titan and Wraith use presets. Map change preserves roster; restore defaults button available.
- Each mech has independent Armor, AP, MP, RP, Energy, magazines and reserve ammunition. AP/MP refill each own phase; base AP 6 plus equipment modifiers, MP from mobility and weight; RP normally 1. Energy persists and regenerates up to capacity at own reset. No universal one-attack limit. Misses consume attack resources.
- All equipped parts contribute Armor and weight once. Armor is health. Destroyed units cannot act; no resurrection.

## Equipment and loadouts
Nine slots: head, core, arms, mobility, reactor, left/right hand, left/right shoulder. Required structural slots, compatible mount types, multi-slot equipment counted once. 64 catalog entries; use equipment.js for exact definitions and descriptions. Overweight movement penalties: <=100% none, >100–110% -1 MP, >110–125% -2, >125–150% -3, >150–200% -4, minimum 1 MP; >200% invalid. Loaded and reserve ammo count toward weight. Weight changes recalculate maximum movement; do not replenish spent MP.
- Reserve ammunition pools: light, heavy, missile, artillery. Per-round weight .1/.4/2/4; reserve storage 1/2/5/10. Each weapon instance owns its magazine. Reload transfers available reserve up to magazine capacity, no discarded rounds, AP cost specified by weapon. Energy weapons do not reload.
- Garage edits Atlas/Viper independently; named loadouts reusable on either. Invalid drafts can save but cannot deploy. Battle resources never write back to garage. Mission restart reconstructs original configuration.
- Weapon roles: rapid close-range guns, precision sniper/railgun, sustained energy weapons, splash explosives, guided missiles, heavy siege weapons. Siege cannon damage 55, penetration 60%, AP 5, weight 34, 3 heavy ammunition per attack, magazine 6. Railgun penetration 75%. See catalog for all other values.

## Position, cover and damage
Grid uses Manhattan distance; row letters and one-based column numbers in spoken coordinates. Movement cardinal, cannot enter occupied or obstacle squares. Minimum and maximum weapon range are hard limits. Full cover blocks LOS; low cover DOES NOT block LOS, but halves hit probability per crossed tile. Intervening living mechs block direct projectiles. Corner grazes do not penalize; sealed full-cover corners block. No generic adjacent-cover bonus. Terrain is not destructible yet.
- Damage types kinetic, energy, explosive. Resistance derived from equipment, not unit name. Negative resistance means vulnerability. Combined resistance capped at 75%, vulnerability at 50%. Penetration multiplicatively reduces positive resistance only. Brace applies the target’s equipment-derived Stability after effective resistance. Damage is floored and actual Armor loss capped at remaining Armor.
- Fortified core: kinetic +30%, explosive +10%, energy -10%; insulated core energy +30%, kinetic -10%; blast-resistant core explosive +30%, energy -5%. Armored head and reinforced arms each kinetic +10%; ceramic plate energy +20%; blast plate explosive +20%.
- Explosives may target enemies, terrain or empty squares; direct targeting of allies prohibited, splash may damage anyone. Manhattan blast radius and falloff (typically .5 per square); full cover blocks propagation, low cover reduces it, low-cover impact halves outward damage, full-cover impact affects attacker-facing side only. Explosive miss can hit intervening low cover or scatter; a miss may still cause damage. Light rocket has no splash.
- Guided missile can route around blocked/low-cover direct lines using cardinal flight path of at most two turns, obeying range and intervening obstacles/units; ordinary direct clear shot preferred.

## Accuracy and tactical actions
Weapon and equipment accuracy plus Aim, minus distance falloff beyond minimum range. Apply a 5% pre-cover floor, halve for each low-cover obstruction, subtract passive and active evasion in percentage points, then cap the final hit chance at 95%. Evasion cannot lower the roll below 5%, or below the pre-evasion chance if heavy cover has already put it under 5%. Direct fire and Overwatch share the calculation, with Overwatch’s existing 15-point shooter penalty.
- Aim costs 1 AP per level. Levels 1–3 add 10, 15 and 17.5 percentage points to accuracy and 5, 10 and 15 points to critical chance on a direct hit. The first committed attack binds Aim to a weapon instance and target, even on a miss. Repeated attacks, inspections and reloads preserve it. Firing at another target or with another mount loses Aim before the roll. Movement of either mech, destruction of the primary target, Overwatch setup and phase end clear it. Ground attacks bind to coordinates and cannot crit.
- Brace and Evade cost 2 AP. Brace, Evade and Overwatch are mutually exclusive. Explicit stance replacements require confirmation and do not refund AP. Movement and normal attacks clear the stance.
- Mobility values are listed as passive evasion / Brace damage reduction / rated active Evade. Scout legs 8 / 10 / 30, hover 10 / 10 / 35, standard legs 3 / 20 / 20, quadruped 2 / 25 / 15, heavy legs 0 / 30 / 10, tank treads 0 / 40 / 5. Scout head and Evasion controller still contribute to passive evasion up to the 10-point cap. The combined 35-point cap limits the applied Evade bonus. Weight utilization has no evasion modifier.
- Evasion affects direct explosive targeting. Evasion misses scatter, and blast damage applies to anyone in the resulting area after cover, resistance and Brace. Ground targeting does not apply the evasion of mechs in the blast.
- Overwatch: reserve a specific weapon by paying its normal AP cost. One reaction per RP on legal enemy movement step; pays ammo/Energy at firing, not setup. Reaction accuracy penalty 15 points; no additional AP cost. Reservation expires own reset; normal attack/movement cancels; reload preserves. Reaction can interrupt movement lethally.
- Undo: latest eligible movement, restores MP/position and prior tactical state; cannot undo a movement that triggered reaction combat. Other successful actions and phase end generally invalidate movement history.
- Danger assessment: expected incoming damage from reachable enemy attacks, including potential reload and repeated single-weapon shots. Not a guaranteed prediction; ignores some combined/scatter possibilities.

## Utilities and shields
- Repair module (hand): 3 AP, 15 Energy, restores up to 20 Armor to self or adjacent ally, two uses per mission. No resurrection. Proposed reduction to 15 remains unapproved/pending.
- Emergency capacitor (shoulder): 2 AP, restores up to 30 Energy, two uses, capped by max Energy.
- NO SHIELD POINTS. Earlier ablative shields superseded. Energy shields grant resistance while active, cost Energy on activation and each own reset after regeneration; shut off if upkeep cannot be paid. May remain on for paid round even if attacks exhaust Energy. Free deactivation; movement/attacks do not cancel. Only one active energy shield per mech. Old shield-generator ID retained for compatibility.
- Compact energy shield (hand): Armor 3, weight 9, activation 1 AP/10 Energy, upkeep 10; kinetic +10%, energy +15%, explosive +10%.
- Heavy energy shield (shoulder): Armor 5, weight 15, activation 1 AP/18 Energy, upkeep 18; kinetic +20%, energy +30%, explosive +20%.
- Armored hand shield: Armor 10, weight 14, passive kinetic +15%, explosive +10%. Armored shoulder shield: Armor 12, weight 18, passive kinetic +15%, explosive +15%. No activation or upkeep; can stack with each other and active energy shield under resistance cap. Physical and energy shields consume mount slots.
- AI can activate shields near threats and deactivate to conserve power; policy is heuristic, not optimized.

## Accessible gameplay and audio
Default Sequential Tactical mode (user-tested and preferred): each movement step, chassis-specific sound, weapon discharge, short spoken action, severity-specific impact, damage/target identity. Other modes Instant summary, Cinematic montage (too fast/insufficient detail for this user), Detailed narration. Browser TTS is separate from NVDA; synthesized sound effects currently used. Future WAV effects and robotic dialogue should be optional asset replacements, no required paid service. Audio resolves independently of synchronous combat; full report retained. Modifier keys alone must not cancel playback; Escape/Skip explicitly skips. Other commands can interrupt playback. Repeat phase summary available.
- Alt+Shift+G enters keyboard battlefield mode; arrow keys explore, Enter activates square, Home returns to commanded mech. Escape/Tab exit outside playback. F1 help, R repeat last action.
- E nearest enemy, F nearest OTHER friendly; Alt+E/F cycle LOS-visible targets (including low cover), Ctrl+E/F all living targets by distance. Shift with Alt/Ctrl reverses. Friendly selection transfers command; consecutive friendly cycle retains origin to avoid two-unit bounce. Distance from active mech, not cursor. No AP/MP cost. The first arrow after a combatant shortcut explores one square from the currently commanded mech.
- S status, A Aim, B Brace, V Evade, O overwatch, Q utilities/shield toggle, T targeting menu, L reload, D danger, U undo. Menu arrow navigation, Enter/Space activate, Escape close. End round, repeat phase, scan, restart, report copy and garage/menu buttons do not yet have dedicated keyboard shortcuts.
- Target evaluation announces coordinate, distance/direction, Armor, resistances/vulnerabilities, LOS and low-cover obstruction locations, usable weapons, predicted damage and accuracy. Friendly navigation announces current/max Energy and remaining AP/MP as well as tactical status. Tactical/full square descriptions include friendly Energy. Brief mode intentionally shorter.
- Native controls and mobile equivalent buttons; text-first, no dependence on color or visual diagrams. Must manually test NVDA and VoiceOver.

## Design constraints for future work
Do not reintroduce shield points or arbitrary named-mech resistance bonuses. Alternate initiative is pending. Avoid silently changing approved rules while implementing unrelated features. Exact numeric values remain provisional balance parameters. Keep this document, ARCHITECTURE.md and ROADMAP.md synchronized with each implementation.

Garage previews show projected loaded weight and capacity, accounting for starting magazines, reserves, and any parts displaced by the candidate mount.

Heavy Artillery (4–10 squares, two shoulders) and the Grenade Launcher (2–4 squares, one hand) use indirect fire. Shots and scatter can cross obstacles. Cover still affects blast damage from the impact square. Normal and Overwatch shots share trajectory rules. Line-of-sight navigation still reports actual sight.

Critical chance is conditional on a hit. Most weapons start at 5% for 1.5× damage. Autocannon, rotary cannon, and siege cannon start at 10% for 1.5×. Sniper rifle and railgun start at 15% for 1.75×. The damage multiplier applies before resistance and Brace. Splash, scatter and ground-targeted attacks deal ordinary damage. The directly targeted mech can take critical damage from a direct explosive hit.

The AI can reload an empty weapon in advance if it can preserve its immediate firing potential and the loaded weapon improves its next-turn firing estimate.


## Garage preset catalog

Atlas and Viper have factory references and purpose-built testing configurations. Selecting a preset shows its starting equipment, ammunition, derived stats, and deployment validity. The explicit Load button applies a copy to the selected mech. A preset's source mech is shown when known and loadouts remain transferable between Atlas and Viper. Personal presets and current drafts can be exported for combat comparisons.


## First Contact

The First Contact scenario starts with enemy coordinates unknown. Both sides share squad contacts. Sensors detect within four Manhattan squares through cover. Direct observation reaches eight Manhattan squares and requires a clear terrain sight line. Weapons still apply their own range and firing-line rules. Known enemy positions stop updating on loss of contact and the last known square remains inspectable. F always selects player-controlled mechs. E and Ctrl+E use current contacts. Alt+E requires direct observation from the active mech. U reverses consecutive safe moves one command at a time. Discovery, reacquisition, improved intelligence, interrupted movement and overwatch (even a miss) lock that command and earlier moves. Later safe moves remain reversible. Previewing or selecting targets spends nothing. P checks all mounted weapons against the selected contact from the cursor, including alternate blast centers and friendly risk using only current squad knowledge. The scout advances toward a waypoint while defenders and snipers can hold until their team acquires a contact.

Reachable square warnings name the detected Overwatch mech and weapon, and distinguish a trigger on that square from the first trigger earlier on the chosen route.

First Contact uses squad-shared radar and identification. Radar-only contacts start anonymous. Direct observation identifies and exposes Armor. Active scan or Advanced radar reveals resistances and previews. Analysis persists for that contact during the mission. Masking blocks passive radar. A jam disables only the affected sensor until its side finishes its next turn.

Manually fired blast weapons require confirmation when a possible impact can damage a friendly mech. The dialog identifies each endangered mech and flags possible destruction. Canceling spends no resources. Automatic Overwatch and AI resolution continue under existing rules.

## Melee in 0.33.0

Melee is a delivery method. It requires a detected enemy exactly one cardinal square away. Diagonals, allies, empty squares and terrain are ineligible. Normal accuracy, Aim, evasion, critical hits, shields, damage resistance and Brace apply. Movement into reach can trigger ranged overwatch. Melee cannot reserve overwatch. A committed strike ends movement undo even on a miss. No knockback or free reactions.

| Attack | Hands | Damage | AP | Energy |
|---|---:|---|---:|---:|
| Body Slam | 0 | 12 kinetic | 3 | 0 |
| Combat Blade | 1 | 18 kinetic | 2 | 0 |
| Hydraulic Fist | 1 | 26 kinetic | 3 | 0 |
| Plasma Sword | 1 | 32 energy | 3 | 20 |
| Heavy Warhammer | 2 | 48 kinetic | 5 | 0 |
| Plasma Greatsword | 2 | 55 energy | 5 | 30 |

Every mech has Body Slam. Heavy Warhammer ignores half of positive kinetic resistance. P announces Body Slam only from an adjacent position. D includes melee threats. The Brawler pairs a Hydraulic Fist with a Plasma Sword.

Combat assistant narration defaults to 1.8 times normal. Speech rate changes do not affect turns, sound effects or screen-reader settings.

P and target actions give estimated hit chances until level 3 intelligence. Estimates ignore hidden target evasion. Fully analyzed targets use the actual chance. Critical chance is conditional on a direct hit. S reports remaining AP first without spending resources or moving the cursor.


## 0.34.1 — Monochrome battlefield

Black backgrounds and white lettering apply throughout. Circles indicate friendly units, diamonds indicate enemies, a solid inset border indicates the active unit, and a dashed cursor indicates location. Desktop cells adapt to the viewport without changing movement distances.


## 0.34.2 — Battlefield overlays

Green circles indicate allies, red diamonds enemies. Full gray tiles indicate full cover and bottom-half gray partial cover. Blue borders show reachable destinations. Open squares show friendly (green) and detected enemy (red) overwatch, diagonally split where both apply. Yellow marks the cursor. G toggles interior coordinates without affecting accessible names.
