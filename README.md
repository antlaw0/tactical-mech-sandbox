# Tactical Mech Sandbox

Audio-first, accessible turn-based tactical combat. Prototype 0.14.1.

## Combat foundation

- engine.js owns unit creation, movement, line of sight, attack previews, action resolution, seeded randomness and AI.
- createUnit defines per-unit maximum AP/MP, equipped weapon IDs, accuracy/evasion modifiers, damage resistances and controller/profile metadata.
- attackPreview is the shared authority for legal attacks, reasons, cost, hit probability and damage. resolveAction returns structured results for movement and attacks.
- All teams use the same rules; starting builds now derive AP, MP, armor and mounted weapon instances from equipment.
- Cover is directional: adjacent terrain on the attack-facing side reduces accuracy by 20 percentage points and damage to 65%; blocked LOS still prevents attacks.
- AI evaluates legal firing positions and targets using expected damage, kill potential, exposure, movement cost, cover and profile-specific range preferences. Scout, defender and sniper profiles are provisional weights.
- main.js owns the accessible UI, cursor, contextual menus, ARIA announcements and sound dispatch. Do not duplicate combat rules here.
- audio.js synthesizes sound effects with Web Audio.
- No fog of war, active energy or ammunition consumption, heat, shields, reactions or garage yet.

## Testing

Use Node.js 22 or newer:
`node --experimental-default-type=module engine.test.mjs`

## Next milestone

Combat resources, magazine instances, reloads, ammunition weight/storage, improved corner cover and resource-aware AI. Then accessible garage. Keep the existing battlefield interactions stable.

## Equipment foundation (0.14)

- equipment.js defines the 30-part catalog, nine slots, unique mounted instances, required slots, multi-slot validation and preset builds.
- All parts contribute armor and dry weight once; weight above 100% reduces movement by tiers and above 200% prevents deployment.
- Base AP 6 plus part modifiers. MP derived from mobility and total dry weight. RP base 1 is reserved for later reactions.
- Weapon definitions contain future energy, ammunition and reload parameters; they do not consume these resources yet.
- Reactor capacity, regeneration and ammo storage are derived metadata until 0.15.
- Atlas, Viper, Reaper, Titan and Wraith use distinct builds. Weapon instances have slot-qualified names and IDs.
- Existing LOS remains in place until the next combat-resource update.

## Range accuracy (0.14.1)

Weapon-specific falloff is subtracted from base accuracy for each Manhattan-distance square beyond minimum legal range. Cover, accuracy and evasion modifiers still apply. Final chance is clamped to 5–98 percent. Maximum and minimum range remain hard limits. AI and UI use the same preview. Values are provisional.
