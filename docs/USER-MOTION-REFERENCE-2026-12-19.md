# User movement reference, 19 December 2026

Status: integrated as four authored movement styles in the 0.8 candidate. See COMBINED-0.8.md and RELEASE.md for verification/deployment. Chosen mapping: guarded fire (1), flowing water (2), confident kick-based air (3), low earth stance (4). This mapping was selected during integration, not explicitly named in the recording.

The user supplied a 140.6-second Photo Booth recording and asked whether work on that input had started. It demonstrates four different character movement personalities. The common ready/cast animations in 0.7 are an earlier checkpoint, not acceptance of one shared fighting style for every character.

## Reference sections

Times are approximate positions in the recording. Descriptions combine inspected frames with a local automatic transcript. They are an animation brief, not motion-capture joint measurements or a verbatim transcript.

| Section | Observed movement and spoken direction | Character animation target |
| --- | --- | --- |
| 0:06–0:14 | First character: bent knees, forward hand, rear hand near the face and a guarded fighting stance. | An asymmetric, grounded guard with a clear weight-bearing leg. Avoid a square, rigid, palms-up idle. |
| 0:14–0:26 | First character steps forward/backward and laterally; the explanation asks for normal human walking. | Natural starts, stops and weight transfer in each direction. Keep the guard relaxed enough to move, without sliding or moving only the arms. |
| 0:26–0:44 | First character demonstrates low, whole-body casting gestures and an overhead ultimate, asking for a more dramatic version. | Distinguish normal cast from ultimate. Let hips and shoulders initiate the motion, followed by the arms, then settle back into the same guard. |
| 0:44–0:57 | Second character: higher, more upright pose, stepping and turning left/right. | A visibly different, taller stance and movement rhythm, with smooth body turns rather than snapping the whole model. |
| 0:57–1:14 | Second character uses crossed/sweeping arms, a forward two-palm push and a larger ultimate gesture. | Broad hand paths and coordinated shoulder movement. Keep both hands readable and avoid wrists or forearms passing through the head/chest. |
| 1:14–1:38 | Third character is described as arrogant and sassy. Hands rest near the hips; movement is more relaxed. A question-mark kick is suggested, with room to improve the demonstration. | A confident posture and distinct walk. Develop a readable kick wind-up, rising/redirecting leg arc, follow-through and recovery. Do not treat an uncertain demonstration as exact joint choreography. |
| 1:38–2:14 | Fourth character is described through a wrestler-like stance, low movement, a sweep and possible takedown. | Lower center of gravity, hands ready, lateral shuffle, crouch/turn and a substantial sweep-shaped action. A real grapple/takedown mechanic is outside the current graphics pass. |
| 2:14–2:20 | Closing explanation asks for creative, human movement and improved interpretations of these inspirations. | Preserve the personality and body mechanics; polish the demonstration rather than copying awkward transitional poses literally. |

The recording names the characters by order, without explicitly assigning their elements. Retain Character 1–4 labels in this brief. Element assignment is a design choice, not an observed fact from the recording.

## Division of work

Claude owns character realism, rig/garment deformation and animation, using a separate worktree. Give Claude this file and access to the local recording. The latest source is local; a fresh GitHub checkout may be behind.

The main agent owns arena lighting and elemental VFX. Coordinate effect release and hand/foot trails with Claude's motion before integration. Do not independently edit `bender.gd`, the fighter generator, character parameters or generated fighter assets while Claude is changing them.

Keep the existing Godot Mobile renderer, character interfaces and authoritative combat rules. A kick may use an existing ability's visual animation; adding new contact damage, grappling, throws or server movement rules requires a separate gameplay decision. Do not delay or hide an already damaging projectile merely to wait for a longer wind-up animation.

## VFX coordination brief

- Character 1: compact, directional casting accents with a larger overhead/whole-body ultimate response. Match the shoulder/hand release rather than starting the effect from a generic idle pose.
- Character 2: sweeping trails that follow the crossing hands, then a clear two-hand release. Keep the chest and opposing character visible through the effect.
- Character 3: kick-driven accents should follow the leg/foot arc rather than appear at the wrists. Preserve the authoritative projectile timing and position.
- Character 4: low, weighty ground responses, grit/dust and a readable sweep arc. Avoid adding a new grapple mechanic under a visual change.

These are proposed visual responses to the demonstrated actions, not claims that specific elements or moves have already been implemented.

## Evidence and acceptance

The upper-body poses and broad hip movement are visible. Feet are frequently cropped or obscured by furniture; this recording cannot establish exact foot contact, stride length or a complete three-dimensional root path. Photo Booth may mirror the view. Do not infer anatomical left/right solely from screen direction.

Show each proposed style in actual Godot footage: ready pose, four-direction movement, cast, ultimate, guard, dodge, hit and recovery. Compare character silhouettes and timing against the relevant reference section. Check skin/garment intersections, hand/foot paths, continuous rotations, gait phase and transitions as well as numerical tests. Retain the Poco performance budget and distinguish Mac render measurements from physical-device tests.

Raw video, review copy, extracted audio and automatic transcript remain outside the source repository and deployment. The private working transcript is at `../../work/user-feedback-2026-12-19/`. It contains recognition errors, including an unclear phrase around 0:26–0:31; do not use that phrase as an exact command. No personal recording or frames are to be included in a public preview.
