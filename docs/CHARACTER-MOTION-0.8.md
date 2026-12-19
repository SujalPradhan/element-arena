# Character motion 0.8

Historical branch handoff at a826fa3. The branch has since been merged. COMBINED-0.8.md records the four additional styles, control/feedback integration and subsequent foot-placement fixes. The measurements and limitations below describe the branch before that integration.

19 December 2026. Scope: the fighter character only. No arena, VFX, server, protocol, input, `main.gd`, `practice.gd`, `effects.gd`, `arena.gd` or `shared/` changes. Mobile renderer and existing character interfaces are unchanged. Branch `character/motion-0.8`, local commits only.

[Before and after, same scripted run](evidence/character-0.8/before-after.mp4). Both halves are actual Godot Mobile renders on Mac (Metal, fixed 60 Hz step, 1280×720). The left half is 0.7 (commit b3030a0), the right half is this branch. The run covers idle, run, stop, strafes, backpedal, diagonal, turn in place, standing and moving palm casts, guard, guard sidestep, heavy and skill casts, dash, hit, jump and settle. Matching stills are in [before-after-stills.jpg](evidence/character-0.8/before-after-stills.jpg) (pairs of 0.7 then 0.8: idle, strafe, run, palm cast, hit, feet). Single clips, stills and raw metrics are in `evidence/character-0.8/before/` and `after/`.

## Changes

- **Planted feet and weight transfer.** New `godot/scripts/foot_planter.gd`, a `SkeletonModifier3D` added by `bender.gd` at runtime. It reads the actor's real motion and plants each foot in world space, swings it on a body-relative arc, and solves both legs with a two-bone IK that softens near full extension. Cadence, stride, duty factor and swing height follow speed. The hips bob over the support foot, sway toward it and drop when a planted foot would otherwise be out of reach. The lower body yaws toward travel up to 68° while the spine counter-rotates, so the torso keeps facing the aim. Heels peel in late stance. Standing still, a foot that drifts out of stance takes a corrective step. On a lateral start the lead foot steps first.
- **Transitions.** Dodge, jump and defeat hand the legs back to their clips and fade the planter out over 120 ms. Whenever one of those clips starts or ends, the legs cross-fade from their last shown pose over 220 ms, which removes the snap the separate leg layer produced. Feet re-plant on the ground after landing. During a hit the hips follow the reaction clip's height. Arm swing in `run` is phase-locked to the procedural stride. Upper-body blends are 100 ms for casts, dodge and hit and 160 ms otherwise (were 65 and 140).
- **Casts, guard and reactions** (`tools/build-realistic-character.mjs`). Palm casts now lead with the hips, rotate the casting shoulder and counter-rotate spine and head. Reach, release and finger opening are staged instead of simultaneous, and wrists extend less. Idle breathes through the spine and has lowered shoulders and a less bent right wrist. Guard hands sit closer with relaxed fingers. A new authored flinch replaces the borrowed hit clip; it starts and ends at the ready pose. All casts still begin and end exactly at the idle hand pose.
- **Hands and clothing.** Fingers curl progressively from index to pinky and open fully on a palm release. The straighter right wrist in idle removes most of the claw look. Half of each wrist's twist is moved into the forearm bone. Arm-wrap vertices no longer follow the hand bones. Neither of the last two changes produced a clearly visible difference in the close-ups.

Proportions were checked and left unchanged: 1.72 m, about 7.6 heads, normal limb lengths except a slightly short upper arm (upper arm to forearm about 1.0 against a typical 1.25). Changing that would mean editing MakeHuman parameters and re-fitting every garment, which was out of proportion to this pass.

## Evidence

All numbers come from the same deterministic scripted runs before and after. A repeat render produced byte-identical metrics. "Slip" is horizontal movement of a foot's ground contact point while it is in contact, per metre the character travels. Shin gap is the closest distance between the two shin bone axes; below about 10 cm the trouser meshes touch.

| Metric | 0.7 | 0.8 |
| --- | --- | --- |
| Foot slip, explore speeds (m per m travelled) | 0.825 | 0.019 |
| Foot slip, server speeds, remote actor at 30 Hz | 0.908 | 0.018 |
| Same with the planter disabled (negative control) | | 0.824 / 0.899 |
| Largest per-frame bone rotation, dash / jump / hit | 85° / 57° / 46° | 14° / 14° / 17° |
| Largest per-frame rotation, moving cast | 79° (pinky) | 33° (forearm) |
| Largest per-frame rotation, strafe left / guard sidestep (worse) | 8° / 7° | 48° / 47° |
| Feet below ground, walking and casting segments | 1.3 to 2.0 cm | 0 |
| Feet below ground, dodge | 2.6 cm | 2.6 cm |
| Frames with shins closer than 10 cm (worse) | 0 | 8 |
| Closest hand to chest or head, casts / hit (worse) | 16.5 / 10.7 cm | 7.5 / 5.9 cm |

The dodge value is the dodge clip's own pose, identical in both versions. In the scripted run the dash starts on a raised stone and the camera loses the actor, so no grounded dodge appears in the footage. Hands now come closer to the body in casts and the flinch but never touch it. The disabled-planter control matches the 0.7 numbers, which shows the slip metric responds to the change rather than to the capture. Freezing the leg animation layer leaves the 0.8 result unchanged because the planter owns the legs.

Planter cost on the M4, headless, four actors: about 24 µs per actor per frame (two runs, `godot/tests/measure_planter.gd`). That is about 0.1 ms for a full match on the Mac. The Poco has not been measured. The planter adds no draw calls, materials, textures or bones.

Checks run on the final tree: 20 Node tests and 91 native assertions pass, including four live Godot WSS clients against the existing preview server. `test/fighter-asset.test.js` and `godot/tests/check.gd` are unchanged.

## Known problems

- **Leg crossing on strafe reversals.** In the first steps after reversing a full-speed strafe, and when stopping a full-speed guard sidestep into the heavy cast, the shins still pass within 10 cm for 1 to 3 frames (8 frames in the whole run, visible as a brief scissor). This is a regression against 0.7, where the leg clips never crossed but slid about a metre per metre. Lateral starts no longer cross.
- **Strafe reversal pop.** The same reversal makes the left thigh turn 48° in one frame. A grace period on `moving` and a smoothed stride velocity were tried and rejected because they made stops slide or pop.
- **Clothing deformation is not materially improved.** The arm wraps' gaps and diagonal bands are how the Ara `arm_wraps` garment is built (six tilted rings with a tattered pattern) and are visible at rest. The tunic and sash are skinned to the body with no secondary motion. Run and strafe close-ups show no clipping through the tunic, but it does not swing or drape.
- **Full-speed strafe is a crossover run.** With the hips turned up to 42° toward travel, the legs pass close to each other at mid-stride. Shins stay at least 14 cm apart in steady strafes; thigh distance is not measured.
- **Right-hand finger spread.** The finger side channel closes the left hand's spread but not the right hand's, whose local axes differ. The right hand keeps its rest spread.
- **Hands still read as tense** in some close-ups, mostly from the rest pose of the MakeHuman hand.
- The four movement personalities in USER-MOTION-REFERENCE-2026-12-19.md are not implemented.

## Rebuild and assets

Rebuild with the pinned Ara checkout, then import:

```
ARA_ROOT=<ara> <ara>/node_modules/.bin/tsx tools/build-realistic-character.mjs
"$GODOT_BIN" --headless --editor --path godot --import --quit
```

The new fighter hash and inputs are in evidence/fighter-source.json. Geometry, skins and textures are unchanged: 36,172 triangles, 69 bones, 13 clips, same materials and texture sizes.

Licenses are unchanged. Generator code: Ara 3D Gen, MIT, revision 3d78dcad462feeeb64db7fe667a7c34105a10a45 (tracked tree clean; the local checkout also holds untracked `element-cache/` and `scripts/element-fighter.ts` from earlier work, which this build does not read). Base mesh, skins and garments: MakeHuman assets, CC0 1.0. All motion is authored in this repository or computed at runtime; no motion capture or third-party animation is used. New code is MIT, Copyright (c) 2026 Sujal Raj Pradhan.

## Verification still missing

No physical Poco run, so phone frame time, heat and touch feel are unknown. No live deployment or online match with the new character. The visual judgement in this document is mine from the captures; the user's visual acceptance is open.
