# GitHub drafts for the user to publish

Not posted or pushed by the agent, following the latest global instructions.

## New issue: Android-first Godot port and Poco X5 Pro acceptance

Implement the existing four-element, four-player arena natively in Godot, targeting Android first and iOS second. Reuse Sculta assets and the GCP authoritative room server. Source: `godot/`; evidence and build instructions: `docs/GODOT.md`.

Implemented: native temple/animated bender, four element effects, solo map exploration, independent touch movement/aim/abilities, target lock, graphics settings and live WSS client. Debug-signed Android arm64 APK and unsigned Apple Silicon Mac archive are built. Four native clients joined the public server; host start, damage and reconnect passed. A rendered native four-player viewport was measured on M4. Physical Poco testing and final graphics parity remain open.

Acceptance still required:
- Poco APK installs/launches, all touch combinations and background/resume work.
- Four physical players finish a match, reconnect, migrate host and rematch.
- Sustained Poco fight captures frame time, heat and battery at Balanced/High.
- Camera/control enjoyment compared with the same laptop build.
- Native art, animations, effects and audio reach the agreed reference quality.
- iOS build/signing/device checks completed after full Xcode is available.

Next action: install the linked test APK on the Poco. Do not close this issue from automated tests alone.

## Progress comment for issues #2–#8

The Sculta browser preview is publicly deployed, with a reproducible asset pipeline, real skin/eight clips, effects and four-player authoritative rooms. A new Android-first Godot 4.8 client now uses the same backend. See `docs/GODOT.md`, screenshots, native frame data, package hashes and public protocol JSON. Tests distinguish simulated touch, actual native rendering, public protocol clients and absent physical-device testing.

Do not close final graphics, animation, device quality or deployment rollback criteria yet. Phone install/comfort/thermals, final native visual parity, iOS and rollback testing remain unverified. The original tool assessment is retained as a dated checkpoint.


## 0.3 progress comment draft

Implemented the next Godot visual/control slice: preserve ceramic/gold/armor/fabric materials; richer temple relief, clouds and water; a new Sculta fractured boulder; wind/flame/water/ice/lightning visuals; two-thumb movement/aim/cast; guard/hit indicators and reactions; original spatial effects audio with mute. Node tests include malformed/silent audio negative controls. Godot tests check replayed-event suppression, simultaneous touch ownership and 64/96-effect plus eight-voice limits. Rendered captures cover every element and the character materials. Physical Poco install/comfort/thermals and final fidelity remain open. No issue was posted by the agent.


## Update draft: Native 0.4 human character and fluid combat presentation

Implemented locally: original Sculta human face/hands/tapered tunic, nine skinned clips, grounded stance and custom casts/guard baked from hand trajectories. Native tests verify imported forearm motion, limb lengths and planted feet, with a frozen-track negative control. Local online windup resumes on authoritative cast confirmation and times out cleanly; death/hit interrupts it. Added actor-following shoulder camera, full camera-segment pillar/wall checks, overhead health labels, real RTT, physical-pixel rendering limits and optional 30/60 FPS diagnostics. Server combat rules/protocol are unchanged.

Evidence: `docs/evidence/godot-motion-0.4.mp4`, per-element/character PNGs, Node motion tests and Godot report. Strict BoneDry IK export was initially motionless and rejected, rather than accepted as successful animation. Mobile scale adaptation has synthetic timing tests; real Poco performance/heat/comfort is still pending. Art is procedural/stylized, not photoreal; face/fingers/cloth lack dedicated simulation. Original reel cannot currently be reopened, so exact choreography/timing parity is unverified.

Release stage and live hashes are in RELEASE.md. Keep this as a draft until the user publishes it. Next: install version 0.4 on the Poco, enable Performance in the menu, run a 10–15 minute four-person fight and compare camera/controls to the Mac build. Record sustained frame time, heat and touch comfort before increasing graphics budgets.

0.4 deployment verified: `element-arena-00004-kkw`, source `bbcffb794fc8497015d0d758555a17f4724ca57f`. Public package/video hashes and post-deployment native/full-match protocol checks pass. This update remains an unpublished draft.


## Update draft: Native 0.5 anatomical face/hands and continuous combat motion

Implemented: pinned CC0 MakeHuman face/hands prepared through Sculta, fitted garments, refined skin/fabric shading and removal of hidden body intersections. BoneDry/native animation now has ten clips, stable arm frames, alternating palm casts and an authored gait. Separate per-actor leg animation preserves running phase while casting. Full-body reactions retain leg ownership. Near-ready abilities buffer one tap for up to 180 ms and obey existing cooldowns; no server rule/protocol change.

Evidence: `godot-character-detail-0.5.png`, per-element PNGs, scripted motion MP4, 18 Node tests and 79 Godot assertions. A new continuity check exposed the old wrist roll and rejects an injected rotation jump. Frozen-joint negative control remains. Buffer tests cover successful readiness, long cooldown and expiration; actors have separate animation resources. APK signatures are checked against a deliberately altered package.

Dependencies/source: pinned MakeHuman CC0 base mesh, Sculta 0.4.7, BoneDry 0.2, Godot 4.8; no Blender. See ASSET-PROVENANCE.md and RELEASE.md for hashes and deployment. Physical Poco install/performance/heat/comfort, four real-device matches and final reel fidelity remain open. Next action: install the new APK, enable Performance, complete a 10–15 minute four-person fight, record the phone's OS/frame-time/thermal behavior and compare controls to the Mac. This is an unpublished draft for the user to post.

0.5 release stage: deployed and verified on `element-arena-00005-f67`, runtime `6bac831f0ff8a455fca598266e5a9556ddd4c7e4`. Public hashes and post-deployment native/full-match checks passed. No GitHub post or push was made.


## Draft update: native 0.6 graphics replacement (issues 2, 3, 4, 8)

The user rejected the 0.5 character and narrowed this pass to graphics. Replaced the complete native figure with a textured Ara/MakeHuman body, skinned tunic/trousers/wraps/sandals, photo skin and articulated fingers. Added revised idle/guard/palm casts, independent gait, frame-rate facing easing, closer camera, balanced lighting, 2x MSAA and textured distant rocks. Inputs, server combat and browser art are unchanged.

Acceptance: compare the actual same-lighting old/new render and 15-second motion MP4; inspect all four elements in Godot; verify complete normalized skin, moving limbs/fingers and continuous rotations. Record original licenses, pinned generator/data hashes and reproducible build. These checks pass locally: 20 Node tests, 81 native assertions, Metal Mobile renders, exported Mac launch and APK signature with a corrupted negative control. See GRAPHICS-RESEARCH-0.6.md and evidence/fighter-source.json. Runtime files are godot/scripts/{bender,arena,combat_camera}.gd, godot/assets/fighter*, assets/animation/fighter.params.json and tools/build-realistic-character.mjs; main.gd changes only credits. Godot tests, staging and native.html carry the preview evidence.

Dependencies: pinned Ara checkout and official MakeHuman CC0 data for rebuild, Godot 4.8/export templates, Java/Android SDK. No Blender or new runtime plugin. Remaining failures/gaps: no physical Poco installation or sustained FPS/heat measurement, no iOS build, no user approval of the new art, no fresh reel timing comparison while Instagram is inaccessible. The short capped M4 frame sample is not a Poco benchmark. Next: share the new visuals, install APK on Poco and measure sustained play before raising art budgets. Source and this ticket draft are local, unpublished. Deployment details and runtime commit belong to RELEASE.md.


0.6 deployment addendum: local runtime commit `60344ed2ee9a4721dceb1f7e50bcb4bcbe0d7eae` is deployed as `element-arena-00006-8fq`. Graphics media are live. Post-deployment 81 native assertions and complete public protocol journey pass. Full APK/Mac downloads currently return 500; HEAD 200 is insufficient. Files exceed Cloud Run's non-streamed HTTP/1 limit. Proposed streaming fix awaits scope approval; see DOWNLOAD-STREAMING-PROPOSAL.md. Nothing was pushed or posted on GitHub.


## Draft update: graphics and motion 0.7 (issues 2, 3, 5, 8)

Graphics-only pass replaces punch poses with ready-to-ready palm trajectories, removes confirmation seeks/rewinds, adds phase-preserving lateral/backward gait, interpolates spell visuals with a 50 ms prediction cap, and refines fire/water/air, ground ripples, cloth banners and lighting. Lightning geometry is combined per branch. No server, controls, cooldowns or protocol changes. The separate download-streaming proposal remains unapplied.

Acceptance evidence: docs/GRAPHICS-MOTION-0.7.md and the 24-second fixed-step native MP4, all four element renders and close-up. 20 Node tests and 91 native assertions pass, including actual moving arms/fingers, continuity, pose return, confirmation without skipped poses, directional footwork and bounded spell interpolation. An initial straight-arm reach failed continuity and was shortened rather than weakening the check. Android code 6 and unsigned Mac export, valid/corrupted APK checks and exported Mac launch pass. Short capped M4 rendering remains near 60 FPS; physical Poco FPS, heat and comfort are unverified. User art acceptance and exact reel parity remain open.

Changed files: tools/build-realistic-character.mjs, godot/assets/fighter.glb, godot/scripts/{bender,effects,arena}.gd, elemental/banner shaders, native/asset tests, render/record helpers and preview staging/page. Rebuild depends on the same pinned Ara/MakeHuman data and Godot 4.8 tooling. Next: review the movie, then sustained physical Poco testing before raising budgets. RELEASE.md records the local commit and GCP state. Source and ticket drafts remain unpublished on GitHub.


0.7 release addendum: runtime `0d26ea05a566f0c00a13cc39d69261dec8781250` is deployed to GCP revision `element-arena-00007-d5n`. Current 24-second MP4 and both PNG full-file hosted hashes pass. All 91 native assertions and independent public match/reconnect/host-migration/rematch checks pass after deployment. The new Mac app is open locally. APK/Mac installer GETs still fail; streaming approval remains pending and no server fix was made. The preview page provides working media links. No GitHub push or issue post.


## Draft update: user movement recording reviewed

The 19 December Photo Booth recording has been reviewed with targeted frame inspection and a local automatic transcript. USER-MOTION-REFERENCE-2026-12-19.md records approximate timestamps for four distinct movement personalities: guarded fighter, higher flowing stance, confident kick-based character, and lower wrestler-like character. Element assignments are not explicitly named in the recording. Numerical pose/foot contact cannot be recovered reliably from the cropped/occluded feet.

Status: reference breakdown and animation/VFX brief only. No video-derived runtime changes are implemented or deployed yet; 0.7 remains current. Claude owns character and animation in a separate worktree; the main agent owns arena lighting and effects. Coordinate release timing/trails without changing authoritative combat or adding grappling under the graphics scope. Raw personal video/audio/transcript stay outside source and deployment. Next: Claude uses this brief and the local recording for character work; integrate matching effects after motion timing is agreed. No GitHub update posted.


## Draft update: local 0.8 effects/lighting pass (issues 2, 5, 8)

Implemented world-space projectile trails with age taper/fade, 200 ms cosmetic retirement after the authoritative core disappears, teleport reset, finite 12-sample/24-vertex geometry and active-spell priority within the existing object cap. Sky sun direction now matches the directional light; brass accents are less bright. No character, server, input or protocol changes. Claude's separate character worktree is untouched.

Evidence: VFX-WORK-0.8.md, 16-second actual native effects preview, all four element screenshots, 91 existing native assertions and 11 dedicated geometry/lifecycle checks. A known incorrect sun direction is rejected. Short capped M4 four-client rendering: 16.662 ms median / 17.390 ms p95, 157 draw calls, 1280×720. No physical Poco test. Stage: local source and evidence only, no new installer or GCP deployment. Four movement personalities and hand/foot release alignment remain unintegrated. Next: combine with the completed character pass, review against the user's recording, then export and measure the combined build. Not pushed or posted.


## Draft combined 0.8 update (issues 2, 3, 5, 7, 8)

Merged character/motion-0.8 at a826fa3 with the effects pass. The branch did not implement the four reference personalities, so the integration adds guarded fire, flowing water, kick-based air and low earth movement/skills, chosen from the user's demonstration. Corrects the mirrored camera-relative keyboard/touch basis, adds limb-bound trails, bounded camera/haptic feedback with a menu toggle, and stronger skill/hit audio. Retains authoritative combat rules/cooldowns. Knee-plane continuity and lateral foot ordering address the integration's foot-placement regression; an unsafe whole-joint limiter was rejected.

Android version code 7 / 0.8.0-preview and unsigned Mac exports are prepared. Large installer delivery is restored via chunked streaming, needed for the user's request to deploy a combined build they can try. Local >32 MiB full-byte/hash regression passes. Exact final native/Node checks, package hashes, actual 40-second Godot movie, four-style lineup and live release state are linked from COMBINED-0.8.md and RELEASE.md. Physical Poco play/FPS/heat/haptics, iOS and final user visual acceptance remain unverified. Source and this draft are local; no GitHub push/post.

0.8 release addendum: deployed to GCP revision `element-arena-00008-472`, runtime `7a7e1e3dbd7054ae9517865b65377a58a52b70d6`. Public APK/Mac full GET/hash verification passes, resolving the earlier delivery failure. Automated Chrome downloads the APK from its actual button and plays the 40-second hosted movie. 91 native assertions, 62 integration checks and independent public three-round/reconnect/host-migration/rematch checks pass after deployment. Physical Poco FPS, heat, speaker/vibration feel and final visual acceptance remain open. No GitHub push, issue post or closure.

## Draft: distinct models merged, 20 December 2026

The user authorized merging the remaining character branch and pushing the combined source. cfe2dfc supplies four separate bodies, hair/face choices, clothing, generated texture inputs and model-loading support. The merge retains all four current movement styles, corrected controls and sensory effects by rebaking 13 generic and 10 element-specific clips into each model. 26 Node tests, 91 native checks and 66 integration checks pass. Actual Metal Mobile lineup and portraits are in evidence/merged-elements-0.8. Public installers remain the previous 0.8 build; no deployment or physical Poco test was performed for these models. See MERGED-ELEMENTS-0.8.md. This is an unposted issue draft.
