# Combined native preview 0.8

The sections below describe the deployed 19 December build. The 20 December source merge adds distinct character models; see [merged model integration](MERGED-ELEMENTS-0.8.md). Those models have not been redeployed.

The character branch `character/motion-0.8` at a826fa3 was merged with the effects pass. The branch supplied foot planting and improved generic casts, but explicitly left the four movement personalities unimplemented. This integration adds those styles, corrects mirrored controls, adds skill feedback and restores large installer delivery. Build/deployment status is in RELEASE.md.

## Movement from the user's recording

The recording does not name elements. The chosen mapping is an art-direction interpretation: Character 1 becomes guarded fire, Character 2 flowing water, Character 3 confident kick-based air, and Character 4 low wrestler-like earth. See USER-MOTION-REFERENCE-2026-12-19.md for the inspected timestamps. No personal recording, frames, speech or transcript are shipped.

Each element has separate ready/guard poses, movement posture, alternating casts, heavy/skill action and ultimate. Fire uses an asymmetric guard and body-led strikes; water crosses/sweeps its hands into a two-palm release; air relaxes its hands near the hips and casts through kicks; earth uses a wider low stance, low sweeping arm actions and a ground-slam ultimate. The same textured human mesh and garments remain. This is authored animation inspired by the demonstrations, not extracted motion capture or a claim of exact choreography.

The asset has 36,172 triangles, 69 bones and 53 clips, with the same shared textures and source licenses. Per-actor animation libraries select their own style and discard unused style clips. Air kicks and earth's ultimate own the full body; other upper-body casts retain locomotion. Hand/foot trails sample the appropriate skeleton limb and fade with the action. Authoritative projectiles and damage are not held back to wait for an animation.

## Controls and skill feedback

The old sideways vector pointed opposite the camera's screen-right direction. Both keyboard and touch movement now use the correct basis; the shoulder offset was corrected to agree. The regression checks project left/right/forward/backward movement through actual Godot cameras at four yaw angles. The same check rejects the old right vector. This is simulated keyboard/touch testing, not physical Poco input.

Confirmed abilities add short bounded camera impulses/FOV response and haptic requests. Ultimates are stronger than normal casts. Spatial sound pitch and volume distinguish stronger skills and hits. Duplicate events do not repeat feedback. The menu can disable camera motion and vibration, and mute sound separately. Android's VIBRATE permission is included. Speaker balance, actual vibration and comfort have not been tested on a physical phone.

## Feet and known limits

Style-specific stance width, crouch and cadence build on Claude's planter. Knee bend planes turn continuously while the IK retains foot contact, lateral swing feet preserve their ordering, and hit reactions retain planted support. An initial whole-joint limiter caused foot penetration and was rejected. The retained solution blends the hips as well as legs through full-body transitions. Air kicks add a cosmetic hop, and a floor-clearance guard lifts only the visual hips when support would penetrate the floor. Authoritative actor positions and hitboxes are unchanged.

Raw deterministic 30 Hz remote-actor scenarios are saved under evidence/combined-0.8. These measure the rendered skeleton, not phone performance. Foot contact, fast reversals and cloth remain approximations; the new styles should not be described as perfect foot locking or physical cloth. Mesh/hand expression and final art quality remain subject to user review.

## Validation

21 Node tests pass, including full read/hash of a file above 32 MiB, small/missing static files, skins, textures, clip continuity and each style's ready-to-ready recovery. Frozen-animation negative controls remain. Native checks cover existing controls/WSS plus all four style poses, air foot lift, body ownership, limb trails, camera/haptic bounds, duplicate confirmations, skeleton replacement and the reversed-controls regression. VFX geometry/lifecycle checks remain separate. Exact counts and raw results are in evidence/godot-checks.json, godot-combined-checks.json and godot-vfx-work-checks.json.

Actual Metal Mobile captures show all four styles and abilities. The 40-second movie is fixed-step scripted native rendering at 1280×720/60 frames per second, without audio. It does not establish real-time performance. Normal-time four-client frame measurements are recorded separately in evidence/godot-multiplayer.json. None of these checks establish sustained Poco FPS, heat, battery or touch comfort.

## Packaging and delivery

Android is debug-signed arm64, version code 7 / 0.8.0-preview. Mac is an unsigned Apple Silicon archive. APK signature verification checks the package, a modified negative control, and compatibility with the previously verified signing certificate. iOS remains unbuilt.

The user's request to deploy a combined build they can try includes restoring installer delivery. Static responses above 32 MiB now use chunked streaming; smaller responses retain Content-Length. Local complete-byte checks and post-deployment public full-file hashes pass for both installers and current media. Automated Chrome downloads the actual APK link and plays the hosted movie. Native and independent public multiplayer journeys also pass; RELEASE.md records the exact runtime source and revision. Existing combat rules, cooldowns and protocol are unchanged. Source/ticket drafts remain local, not pushed or posted on GitHub.
