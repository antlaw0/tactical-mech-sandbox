# Tactical Mech Sandbox — game design
Current rules for prototype 0.37.4, reviewed December 19, 2026. Exact runtime behavior and numeric catalog values are governed by current source. Approved future decisions are tracked separately in ROADMAP.md; historical releases are in CHANGELOG.md.

For implemented strategic campaign rules and provisional financial values, see [STRATEGIC_DESIGN.md section 11](STRATEGIC_DESIGN.md#11-first-playable-campaign-slice-0374). Authored tactical objectives are described below; ordinary elimination rules are unchanged. Campaign pilot skill modifiers, recruitment and mech procurement are specified in [STRATEGIC_DESIGN.md sections 13–14](STRATEGIC_DESIGN.md#13-approved-next-campaign-slice--pilot-recruitment-assignments-and-mech-procurement-december-19-2026); sandbox and autonomous enemies use the original baseline.

## Vision
Audio-first, screen-reader-accessible, turn-based tactical mech RPG inspired by XCOM-style positional combat and modular Armored Core-style construction. Meaningful equipment tradeoffs, not a universally superior build. Hear the battle; inspect exact statistics when needed. The player is a remote commander directing a squad of human operators who each control a remote mech, not a first-person mech pilot. The battlefield should feel like a tactical simulation and command station. Favor persistent, high-contrast spatial state and a precise communications terminal over projectile animation or floating damage numbers; audio and textual equivalents remain essential. Keep world and narrative canon in separate private franchise documentation. Longer-term ambition is persistent asynchronous multiplayer; current game is a local single-player sandbox. A separately developed mercenary campaign/management layer is planned; see [STRATEGIC_DESIGN.md](STRATEGIC_DESIGN.md) for proposed strategic gameplay and integration boundaries.

## Encounter and activation
- Elimination objective. Player commands all friendly mechs; AI commands enemies. Both obey shared combat rules.
- Team phases: player can distribute actions and movement among surviving friendlies, then explicitly ends round. Enemies activate individually. After enemy phase, surviving friendlies reset and round increments. No CTB or alternating activation system yet.
- 19 maps, independent rosters of 1–5 units per team, repeated templates allowed. Atlas and Viper use garage loadouts on either side; Reaper, Titan, Wraith and Brawler use presets. Map change preserves roster; restore defaults button available.
- Each mech has independent Armor, AP, MP, RP, Energy, magazines and reserve ammunition. AP/MP refill each own phase; base AP 6 plus equipment modifiers, MP from mobility and weight; RP normally 1. Energy persists and regenerates up to capacity at own reset. No universal one-attack limit. Misses consume attack resources.
- All equipped parts contribute Armor and weight once. Armor is health. Destroyed units cannot act; no resurrection.

## Equipment and loadouts
Nine slots: head, core, arms, mobility, reactor, left/right hand, left/right shoulder. Required structural slots, compatible mount types, multi-slot equipment counted once. Use equipment.js for exact definitions and descriptions. Overweight movement penalties: <=100% none, >100–110% -1 MP, >110–125% -2, >125–150% -3, >150–200% -4, minimum 1 MP; >200% invalid. Loaded and reserve ammo count toward weight. Weight changes recalculate maximum movement; do not replenish spent MP.
- Reserve ammunition pools: light, heavy, missile, artillery. Per-round weight .1/.4/2/4; reserve storage 1/2/5/10. Each weapon instance owns its magazine. Reload transfers available reserve up to magazine capacity, no discarded rounds, AP cost specified by weapon. Energy weapons do not reload.
- Garage edits Atlas/Viper independently; named loadouts reusable on either. Invalid drafts can save but cannot deploy. Battle resources never write back to garage. Mission restart reconstructs original configuration.
- Weapon roles: rapid close-range guns, precision sniper/railgun, sustained energy weapons, splash explosives, guided missiles, heavy siege weapons. Siege cannon damage 55, penetration 60%, AP 5, weight 34, 3 heavy ammunition per attack, magazine 6. Railgun penetration 75%. See catalog for all other values.

Garage previews show projected loaded weight and capacity, accounting for starting magazines, reserves, and any parts displaced by the candidate mount.

## Position, cover and damage
Grid uses Manhattan distance; row letters and one-based column numbers in spoken coordinates. Movement cardinal, cannot enter occupied or obstacle squares. Minimum and maximum weapon range are hard limits. Full cover blocks LOS; low cover DOES NOT block LOS, but halves hit probability per crossed tile. Intervening living mechs block direct projectiles. Corner grazes do not penalize; sealed full-cover corners block. No generic adjacent-cover bonus. Terrain is not destructible yet.
- Damage types kinetic, energy, explosive. Resistance derived from equipment, not unit name. Negative resistance means vulnerability. Combined resistance capped at 75%, vulnerability at 50%. Penetration multiplicatively reduces positive resistance only. Brace applies the target’s equipment-derived Stability after effective resistance. Damage is floored and actual Armor loss capped at remaining Armor.
- Fortified core: kinetic +30%, explosive +10%, energy -10%; insulated core energy +30%, kinetic -10%; blast-resistant core explosive +30%, energy -5%. Armored head and reinforced arms each kinetic +10%; ceramic plate energy +20%; blast plate explosive +20%.
- Explosives may target enemies, terrain or empty squares; direct targeting of allies prohibited, splash may damage anyone. Manhattan blast radius and falloff (typically .5 per square); full cover blocks propagation, low cover reduces it, low-cover impact halves outward damage, full-cover impact affects attacker-facing side only. Explosive miss can hit intervening low cover or scatter; a miss may still cause damage. Light rocket has no splash.
- Guided missile can route around blocked/low-cover direct lines using cardinal flight path of at most two turns, obeying range and intervening obstacles/units; ordinary direct clear shot preferred.

Heavy Artillery (4–10 squares, two shoulders) and the Grenade Launcher (2–4 squares, one hand) use indirect fire. Shots and scatter can cross obstacles. Cover still affects blast damage from the impact square. Normal and Overwatch shots share trajectory rules. Line-of-sight navigation still reports actual sight.

## Accuracy and tactical actions
Weapon and equipment accuracy plus Aim, minus distance falloff beyond minimum range. Apply a 5% pre-cover floor, halve for each low-cover obstruction, subtract passive and active evasion in percentage points, then cap the final hit chance at 95%. Evasion cannot lower the roll below 5%, or below the pre-evasion chance if heavy cover has already put it under 5%. Direct fire and Overwatch share the calculation, with Overwatch’s existing 15-point shooter penalty.
- Aim costs 1 AP per level. Levels 1–3 add 10, 15 and 17.5 percentage points to accuracy and 5, 10 and 15 points to critical chance on a direct hit. The first committed attack binds Aim to a weapon instance and target, even on a miss. Repeated attacks, inspections and reloads preserve it. Firing at another target or with another mount loses Aim before the roll. Movement of either mech, destruction of the primary target, Overwatch setup and phase end clear it. Ground attacks bind to coordinates and cannot crit.
- Brace and Evade cost 2 AP. Brace, Evade and Overwatch are mutually exclusive. Explicit stance replacements require confirmation and do not refund AP. Movement and normal attacks clear the stance.
- Mobility values are listed as passive evasion / Brace damage reduction / rated active Evade. Scout legs 8 / 10 / 30, hover 10 / 10 / 35, standard legs 3 / 20 / 20, quadruped 2 / 25 / 15, heavy legs 0 / 30 / 10, tank treads 0 / 40 / 5. Scout head and Evasion controller still contribute to passive evasion up to the 10-point cap. The combined 35-point cap limits the applied Evade bonus. Weight utilization has no evasion modifier.
- Evasion affects direct explosive targeting. Evasion misses scatter, and blast damage applies to anyone in the resulting area after cover, resistance and Brace. Ground targeting does not apply the evasion of mechs in the blast.
- Overwatch: reserve a specific weapon by paying its normal AP cost. One reaction per RP on legal enemy movement step; pays ammo/Energy at firing, not setup. Reaction accuracy penalty 15 points; no additional AP cost. Reservation expires own reset; normal attack/movement cancels; reload preserves. Reaction can interrupt movement lethally.
- Undo: latest eligible movement, restores MP/position and prior tactical state; cannot undo a movement that triggered reaction combat. Other successful actions and phase end generally invalidate movement history.
- Danger assessment: expected incoming damage from reachable enemy attacks, including potential reload and repeated single-weapon shots. Not a guaranteed prediction; ignores some combined/scatter possibilities.

Critical chance is conditional on a hit. Most weapons start at 5% for 1.5× damage. Autocannon, rotary cannon, and siege cannon start at 10% for 1.5×. Sniper rifle and railgun start at 15% for 1.75×. The damage multiplier applies before resistance and Brace. Splash, scatter and ground-targeted attacks deal ordinary damage. The directly targeted mech can take critical damage from a direct explosive hit.

## Utilities and shields
- Repair module (hand): 3 AP, 15 Energy, restores up to 20 Armor to self or adjacent ally, two uses per mission. No resurrection. Proposed reduction to 15 remains unapproved/pending.
- Emergency capacitor (shoulder): 2 AP, restores up to 30 Energy, two uses, capped by max Energy.
- NO SHIELD POINTS. Earlier ablative shields superseded. Energy shields grant resistance while active, cost Energy on activation and each own reset after regeneration; shut off if upkeep cannot be paid. May remain on for paid round even if attacks exhaust Energy. Free deactivation; movement/attacks do not cancel. Only one active energy shield per mech. Old shield-generator ID retained for compatibility.
- Compact energy shield (hand): Armor 3, weight 9, activation 1 AP/10 Energy, upkeep 10; kinetic +10%, energy +15%, explosive +10%.
- Heavy energy shield (shoulder): Armor 5, weight 15, activation 1 AP/18 Energy, upkeep 18; kinetic +20%, energy +30%, explosive +20%.
- Armored hand shield: Armor 10, weight 14, passive kinetic +15%, explosive +10%. Armored shoulder shield: Armor 12, weight 18, passive kinetic +15%, explosive +15%. No activation or upkeep; can stack with each other and active energy shield under resistance cap. Physical and energy shields consume mount slots.
- AI can activate shields near threats and deactivate to conserve power; policy is heuristic, not optimized.

## Accessible gameplay, controls and visuals
Default Sequential Tactical mode: individual movement steps, chassis-specific sounds, weapon and outcome cues, short assistant narration. Other modes: Instant summary, Cinematic montage and Detailed narration. Enemy combat resolves synchronously; playback is separate. Browser assistant speech is independent of NVDA, defaults to 1.8×, and can be adjusted from 1 to 3. Ordinary cursor navigation and modifier keys do not cancel enemy presentation; explicit Escape/Skip, a new committed action, restart/exit can stop it. Disabling assistant speech cancels speech, not necessarily all effects/radio.
- For keyboard commands, see [README.md](README.md); native controls and mobile buttons provide equivalent interaction. Target evaluation exposes coordinates, direction, distance, Armor, applicable resistance and weapon forecasts subject to fog intelligence. Friendly details include Energy and AP/MP; S announces remaining AP first. Brief square descriptions are intentionally shorter.
- Keep the battlefield visible during normal combat on both desktop and mobile; independent command panels and zoom/pan/cursor-follow accommodate small viewports rather than enforcing a fixed map size. Green circles denote allies, red diamonds enemies, full gray tiles full cover, bottom-half gray partial cover, blue borders reachable squares, green/red shading friendly/detected enemy overwatch (split when overlapping), yellow cursor, white inset active mech, double diamond target. G toggles interior coordinates; spoken labels and axes remain. Cursor blinking is independently configurable. No informational dependence on color alone.
- Treat telemetry as the precise public record: desktop persistent independently scrolling, color-coded and explicitly categorized terminal with pinned command field; mobile Log/Commands hosts share the same messages and input. Mobile compact/expandable telemetry remains future work. Do not substitute visual-only cues for information in speech or text.
- Keyboard shortcuts are primary for efficient nonvisual play, but preserve native, visibly named controls inside Commands, Settings and Help for touch, external voice control, switch access and discoverability. Native voice commands complement rather than replace operating-system dictation and accessibility software. See README for current controls and ROADMAP for proposed enhancements.
- Recorded MP3 effects supplement synthesized fallback cues. One movement cue per traversed square, matched to mobility type. Explosive shots use separate discharge/impact cues; artillery includes incoming whistle. Impact volume scales by .6 per square from the intended impact point; destruction has a separate mechanical breakup cue even for lethal explosive/artillery hits.
- Pilot radio is a separate presentation layer. Friendly pilots are assigned matching Atlas/Viper voices when available, then unique remaining voices; enemy pilots do not speak. Selection acknowledgment: 24% after 550 ms. Ordinary battlefield move: one 10% roll per actual square, capped at 100%. Validated console combat orders instead request one acknowledgment or the existing attack-result callout; other explicit feedback requests use the addressed friendly pilot and never change combat rules. Confirmed kills, critical hits, critical Armor crossings (25%), and friendly destruction have protected priority. Friendly death can use final transmission or a surviving witness. Heavy damage (at least 25% of maximum Armor lost in one attack) has a 75% candidate chance. Fatal friendly hits can select a surviving squadmate with 42% probability when one is available; otherwise use the downed pilot's final transmission.
- Always announce pilot hits and misses is enabled by default, elevating observed outgoing result calls to protected priority and probability 100%; disabled gives ordinary hit 50% and miss 60% candidate chances. Confirmed kills always pass the chance check, but mute, unavailable audio, missing clips or cancellation can still suppress playback. No hidden damage/kill announcements. Radio competes with routine chatter and respects action priority, cooldowns and playback availability. During pilot speech, effects duck to 35% of configured volume; phased assistant narration waits its turn.
- Live NVDA, VoiceOver and audio listening remain necessary beyond automated tests.

## Tactical intelligence and AI
Every deployed enemy has a selectable level 1–5 (defaults Brawler 1, Reaper 2, Atlas/Viper 3, Titan 4, Wraith 5). Each level gives 20 percentage points of awareness of known overwatch, checked deterministically by mech ID, seed and round without consuming combat randomness. Hidden or unidentified radar-only contacts are not known overwatch threats. AI evaluates routes by movement cost, predicted incoming damage, remaining Armor, overlapping reactions and role. Assault units tolerate more risk, snipers less; a healthy defender may screen a weaker later-acting ally. Each watcher counts once per route. Detours consume actual MP. All movement still triggers legal reactions regardless of planner knowledge. A committed move continues on newly discovering a hidden unit unless blocked or interrupted by actual combat.

The AI can reload an empty weapon in advance if it can preserve its immediate firing potential and the loaded weapon improves its next-turn firing estimate.

## Garage preset catalog

Atlas and Viper have factory references and purpose-built testing configurations. Selecting a preset shows its starting equipment, ammunition, derived stats, and deployment validity. The explicit Load button applies a copy to the selected mech. A preset's source mech is shown when known and loadouts remain transferable between Atlas and Viper. Personal presets and current drafts can be exported for combat comparisons.


## First Contact

The First Contact scenario starts with enemy coordinates unknown. Both sides share squad contacts. Sensors detect within four Manhattan squares through cover. Direct observation reaches eight Manhattan squares and requires a clear terrain sight line. Weapons still apply their own range and firing-line rules. Known enemy positions stop updating on loss of contact and the last known square remains inspectable. F always selects player-controlled mechs. E and Ctrl+E use current contacts. Alt+E requires direct observation from the active mech. U reverses consecutive safe moves one command at a time. Discovery, reacquisition, improved intelligence, interrupted movement and overwatch (even a miss) lock that command and earlier moves. Later safe moves remain reversible. Previewing or selecting targets spends nothing. P checks all mounted weapons against the selected contact from the cursor, including alternate blast centers and friendly risk using only current squad knowledge. The scout advances toward a waypoint while defenders and snipers can hold until their team acquires a contact.

Reachable square warnings name the detected Overwatch mech and weapon, and distinguish a trigger on that square from the first trigger earlier on the chosen route.

First Contact uses squad-shared radar and identification. Radar-only contacts start anonymous. Direct observation identifies and exposes Armor. Active scan (2 AP, 12 Energy, range 8) or Advanced radar reveals resistances and previews; Advanced radar extends passive radar range by two squares. Analysis persists for that contact during the mission. Masking blocks passive radar. A Targeted jammer (2 AP, 12 Energy, range 6, detected target required) disables only the affected sensor until its side finishes its next turn; direct sight and squad-shared contacts still work.

Manually fired blast weapons require confirmation when a possible impact can damage a friendly mech. The dialog identifies each endangered mech and flags possible destruction. Canceling spends no resources. Automatic Overwatch and AI resolution continue under existing rules.

## Melee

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

P and target actions give estimated hit chances until level 3 intelligence. Estimates ignore hidden target evasion. Fully analyzed targets use the actual chance. Critical chance is conditional on a direct hit. S reports remaining AP first without spending resources or moving the cursor.

## Design constraints
Do not reintroduce shield points or arbitrary named-mech resistance bonuses. Alternate initiative is pending. Avoid silently changing approved rules. Numeric values remain provisional balance parameters. See ROADMAP.md for proposals and AGENTS.md for update policy.




## Authored objectives (0.38.0)

Besides default elimination, main contracts may require a designated hostile mech destroyed or surviving a specified number of complete hostile phases (early elimination also wins). Demolition counts destroyed stationary mission objects instead of mechs, with immediate victory once the required count is reached, even if enemies remain. At least one friendly must survive; simultaneous completion and total friendly loss is a draw. Operation Blackout uses three public arrays, each with 35 armor; five defenders. Objects block movement and intervening fire/blast lines until destroyed; normal damage, cover, ammo, Energy, AP, accuracy and blast scatter apply. They do not act or react and have no resistance, evasion or stance. Inspect or attack by named square actions and existing typed/voice weapon commands. No general destructible terrain, objective fog, extraction, escort or capture rules yet.
