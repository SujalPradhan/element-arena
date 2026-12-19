# Godot native preview

Public downloads: https://element-arena-1028298736805.us-central1.run.app/native.html

Updated 19 December 2026. Engine: Godot 4.8 stable, official `6b1d9928d`. Native project: `godot/project.godot`. The first device target is Poco X5 Pro, Android arm64, landscape. iOS is secondary. The latest user instructions delegated the engine choice and approved mobile work, superseding the earlier desktop-only direction.

## Current 0.8 combined preview

See COMBINED-0.8.md for the merged character/effects work, four styles, corrected keyboard/touch direction, skill feedback and installer streaming. Version code 7, Android arm64; unsigned Apple Silicon Mac. Physical phone performance/haptics remain untested. RELEASE.md records exact deployment and download validation.

## Previous 0.7 graphics and motion preview

[Visible changes, video and exact verification](GRAPHICS-MOTION-0.7.md). Ready-to-ready palm actions, confirmation without skipped poses, directional footwork, render-rate spell interpolation, softer elemental effects, cloth banners and more directional lighting. Same Godot Mobile renderer and performance caps; no gameplay or server changes. Twenty Node tests and 91 native assertions pass. Android code 6 / 0.7.0-preview and unsigned Mac exports are built locally. Physical Poco performance remains untested; iOS remains unbuilt. Public package delivery is still blocked by the separate streaming issue. See RELEASE.md for current live media and runtime source.

## Previous 0.6 graphics preview

The user rejected the 0.5 figure. Native 0.6 replaces the complete body, skin, clothes and rig with Ara/MakeHuman assets. This is a graphics-only update; server combat, controls and browser art remain unchanged. [Before/after, repositories, licenses and rebuild instructions](GRAPHICS-RESEARCH-0.6.md).

Twenty Node tests and 81 native assertions pass, including four actual Godot WSS clients. The Mac archive launches; Android code 5 exports and passes signature verification with a corrupted negative control. A capped four-client M4 render recorded 16.658 ms median / 17.377 ms p95 at 1280×720. No physical Poco installation or sustained performance has been checked. Current source and ticket drafts remain local. See [release state](RELEASE.md) for deployment details.

## Decision

Choose Godot with GDScript and its Mobile renderer. It imports the Sculta temple and Ara/MakeHuman character GLBs, runs natively on the user's M4 MacBook Air, has native multitouch input, and can use the current authoritative WSS backend. This avoids moving the room simulation or maintaining a second combat rules implementation for multiplayer. Godot is a better fit for this native mobile iteration than expanding the browser client. A change of engine alone does not establish better controls or finished graphics.

POCO lists a Snapdragon 778G and Adreno 642L for the X5 Pro. Treat it as a mobile performance target, not as a desktop graphics budget. Start at Balanced, capped at 1280×720 internal 3D pixels while preserving aspect ratio (1280×576 on a 2400×1080 display). High caps at 1920×1080 and enables glow. Both tiers now use 2x MSAA. Mobile resolution can adapt downward after sustained slow frames and recover slowly; the menu offers a 30 or 60 FPS cap and optional frame-time/resolution/RTT display. Neither setting has been benchmarked on a physical Poco. The phone's 120 Hz display is not a promise of 120 FPS gameplay.

Sources: [POCO specifications](https://www.po.co/global/product/poco-x5-pro-5g/specs/), [Godot renderer guide](https://docs.godotengine.org/en/stable/tutorials/rendering/renderers.html), [Android export](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_android.html), [iOS export](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_ios.html).

## Implemented

- Sculta island, gateway, pillars, braziers, earth wall, ice lance and costume GLBs. Original sources remain in `assets/sculta`. `tools/sync-godot-assets.mjs` copies and independently hashes the runtime GLBs.
- Complete Ara/MakeHuman textured character, skinned garments, articulated fingers and ten native clips. See [0.6 source and comparison](GRAPHICS-RESEARCH-0.6.md). There are no Blender dependencies.
- Stone shading, animated water, reflection probe, directional shadows, sky/fog, vegetation, banners and elemental visual effects. This remains an early stylized port, below the requested final fidelity.
- Solo Explore with walking, aiming, abilities, all four elements and automatic respawn. No room/server is needed for this mode. Its effects are a local preview, not the authoritative multiplayer simulation.
- Native WebSocket client using the existing Cloud Run server. Room codes, four-player cap, host start, authoritative damage/rounds, target lock, reconnect and return-to-lobby use the existing protocol.
- Left thumbstick plus independent right-side touch controls, right-side camera drag, hold CAST/GUARD, jump/dodge/abilities, on-screen element switching in Explore and graphics settings. Mouse/keyboard support remains available for comparison.
- Android debug-signed arm64 APK and unsigned Apple Silicon Mac archive. Engine and project license notices are included, with an in-game credits/license view.

## Run and build

Open `godot/project.godot` in Godot 4.8 and press Play. The downloaded editor is at `../../work/tools/godot/Godot.app` relative to this repository. It was verified against the official release SHA-512 before execution. The official export-template archive was also checksum verified.

```sh
ARA_ROOT=/path/to/pinned/ara /path/to/pinned/ara/node_modules/.bin/tsx tools/build-realistic-character.mjs
node tools/sync-godot-assets.mjs
"$GODOT_BIN" --headless --editor --path godot --import --quit
"$GODOT_BIN" --path godot -- --explore
"$GODOT_BIN" --headless --path godot --script res://tests/check.gd
"$GODOT_BIN" --path godot --rendering-method mobile --rendering-driver metal --script res://tests/render_preview.gd
"$GODOT_BIN" --path godot --rendering-method mobile --rendering-driver metal --script res://tests/render_multiplayer.gd
"$GODOT_BIN" --headless --path godot --export-debug Android builds/element-arena-android.apk
"$GODOT_BIN" --headless --path godot --export-debug macOS builds/element-arena-macos.zip
node tools/stage-native.mjs
```

Set `GODOT_BIN` to the editor executable before using these commands. Android export requires matching Godot templates, Java 17, Android platform 36, build tools 36.1.0 and command-line tools. Existing Java/Android SDK installations were reused; missing official SDK packages were checksum verified and installed. Godot's Android SDK/Java settings point to those local installations. No Play Store release key or Apple credentials were created. Build archives, caches and export credentials are Git-ignored. The downloadable artifacts are copied to `public/downloads` for the authorized GCP preview deployment, not committed as large Git binaries.

The Android APK is a test build, not a Play Store AAB. The Mac archive is unsigned and not notarized. iOS has a placeholder export preset but was not exported: full Xcode and Apple signing/provisioning are unavailable. Do not claim an iOS build exists.

## Earlier port checks

- Godot asset import and runtime start; all ten native character clips and costume attachments imported. The body has no UVs, so tangent generation is disabled for that GLB; no tangent-dependent body material is used.
- Headless native tests: invalid actions/elements, movement, all element skills/heavies, respawn, home/explore/exit, real skin/clips, material merging, simulated two-finger movement/cast, independent release, menu input reset, element changes.
- Four actual Godot WebSocket clients connected to the public GCP endpoint: room join, host restriction/start, authoritative damage and same-identity reconnect. Forced reconnect can print an mbedTLS close warning; recovery and identity checks passed.
- Actual Metal Mobile render on M4, one explorer, 240 measured frames after warm-up: approximately 16.7 ms median. A separate four-client live render also showed approximately 16.7 ms median at a 1280×720 logical viewport, 0.75 3D scale. The solo phone-layout check uses a 1600×720 logical viewport to match the Poco aspect ratio. This is capped frame pacing from short Mac runs, not a GPU capacity claim or a phone benchmark. See the raw JSON for p95 and draw calls.
- Exported Mac app launched directly from the generated app bundle. Android APK signature verified. A deliberately modified copy was rejected by the same verifier. `aapt2` parsed the package, landscape orientation, internet permission and Mobile renderer metadata. Its template reports a dangling unused themed-icon resource warning; legacy `aapt` also rejects a feature attribute type while `aapt2` parses it. These do not substitute for installing the APK on a phone.
- Existing Node suite: 18 tests pass, production web build passes. Separate public protocol check completed a three-round match, shared champion, host migration, lobby and rematch.

Evidence: [native checks](evidence/godot-checks.json), [solo frame data](evidence/godot-render.json), [four-client rendered frame data](evidence/godot-multiplayer.json), [build hashes](evidence/godot-build.json), [APK verifier negative control](evidence/godot-apk-integrity.json), [public protocol](evidence/live-protocol.json), [hosted download hashes](evidence/godot-downloads-live.json).

![Native Godot exploration](evidence/godot-explore.png)

## Acceptance still required

Install and launch the APK on the Poco X5 Pro. Exercise move/look/cast simultaneously, menu/background/resume, edge respawn, graphics changes and a full four-person match over separate internet connections. Compare enjoyment and camera comfort against the laptop build using the same map and abilities. Run a sustained 10–15 minute fight and record frame time, temperature, battery and device/OS version. Current automated touch checks cannot establish comfort or thermal stability.

The port does not yet reproduce the browser's complete shader/post-processing art, nor the original reel's unknown animation/combat tuning. Fingers articulate in 0.6; expressive faces, real cloth, ragdolls, persistent/scaled rooms and final high-fidelity art remain unfinished. Do not call this final parity or mobile performance validated.


## 0.3 visual and control update

- Corrected material mapping: ceramic mask, metal armor, gold trim and leather retain distinct materials; element-coloured fabric uses a separate woven shader.
- Added stone relief, wear/moss variation, reflective caustic water and a static cloud sky/radiance capture. The cloud cube is cached rather than recalculated each frame.
- Authored `assets/sculta/boulder.sculta`; strict Sculta export/import and hashes pass. The Godot runtime uses the new fractured rock rather than a generic sphere.
- Replaced generic spell balls/rings with wind ribbons, layered shader flames, ice, earth/dust, water trails and branching lightning. Lightning begins at hand height. Balanced is capped at 64 simultaneous visual objects, High at 96. Quality changes release excess visuals. These are rendering limits; combat timing/damage remains authoritative on the existing server.
- Dragging CAST or GUARD aims while the button remains held. Independent finger ownership supports movement, aiming and casting with two thumbs, and releasing one of two held cast fingers preserves the remaining hold.
- Added target/aim markers, hit confirmation, damage-edge feedback, hit/dodge/cast animation reactions and a guard cue. Repeated server events do not replay feedback.
- Added original procedural mono effects audio, an eight-voice spatial pool and an in-game mute control. Rebuild with `python3 tools/build-sfx.py`. PCM checks reject silence and malformed WAV files; waveform checks are not a listening test or proof of good speaker balance. Render verification uses the Dummy audio driver to avoid playing sounds during automation.
- Aligned local Explore water/ultimate visual forms with the authoritative snapshot renderer. Explore remains a visual preview and does not implement multiplayer damage rules.

New source is scoped to native graphics, feedback, controls and their assets/tests. The server protocol and multiplayer damage/round simulation are unchanged. Node checks now include six original audio assets and negative controls. Native checks add two-thumb aiming, duplicate event rejection and effect/voice limits. Actual native frames are saved for every element and the corrected character materials. Physical Poco install, sustained performance, comfort and speaker/headphone checks remain open.

![Before 0.3](evidence/godot-before-0.3.png)
![Updated fire effects](evidence/godot-fire-0.3.png)
![Corrected character materials](evidence/godot-character-0.3.png)


## 0.4 character and motion update

The native character uses `bender-combat.glb` and `native-outfit.glb`; the earlier browser body/costume remain separate. Original Sculta sources add an unmasked face, eyes/brows/nose/lips, hair, palms/fingers, tapered tunic, sleeves, wraps, sash and split tabard. Surface materials distinguish skin, fabric, hair and leather. This remains a stylized procedural model, not a scanned or photoreal character. Fingers and face are not individually articulated; clothing has no real-time cloth simulation.

`native-combat.json` authors hand trajectories, torso turn and weight shifts. `tools/build-native-character.mjs` bakes idle, two casts and guard at 60 Hz with analytic two-bone arm/leg solves and planted feet, preserving the BoneDry skin and other clips. An initial strict BoneDry IK/actuate probe exported successfully but yielded frozen forearm tracks; it was rejected. Independent tests now sample real GLB joint transforms, limb lengths, feet and hand extension, and reject a deliberately frozen track. Godot checks also sample the imported strike with blending disabled for measurement.

Local online inputs begin a windup immediately, hold before release, then continue on the server's cast event. An unconfirmed action times out to idle. Hit/death cancel it. Damage, movement and spell spawning remain server-authoritative; there is no movement prediction. The camera follows interpolated actor positions, uses lower shoulder framing and checks the full segment against pillars and earth walls. Opponent names/health render overhead. RTT uses the existing server ping/pong.

The mobile pixel controller is checked with synthetic slow/recovery/pause/30-FPS sequences. Those tests validate its bounds and hysteresis, not Poco performance. Native Metal Mobile capture on M4 and a four-client public match verify the actual scene renders. The headless report records 68 assertions, including camera crossings, action confirmation/timeout, guard and real RTT. The Node suite has 17 tests. All four native clients and protocol clients are automated, not four physical phones.

The [15-second motion preview](evidence/godot-motion-0.4.mp4) is scripted local Explore recorded through Godot Movie Maker, converted to H.264 without audio. It demonstrates the model, casts/guard, movement and elemental effects. It is not a phone benchmark or an online combat recording. Regenerate with `godot/tests/record_motion.gd` and Godot's `--write-movie`; use the 1280×720 capture viewport. Reference access/timing limitations remain in REFERENCES.md.

![Native 0.4 character](evidence/godot-character-0.4.png)


## 0.5 realism and motion update

Native face/hands now use licensed MakeHuman core anatomy, prepared and exported through Sculta. See ASSET-PROVENANCE.md for the pinned source, CC0 asset license and SHA-256. The Sculta garment uses fitted sleeves, a slimmer fabric sash, finer weave and softened normals. Hidden duplicate body surfaces are removed to avoid intersections. A separate close-up capture shows the actual face/hand geometry.

Each character owns an independent animation library. A second AnimationPlayer runs only the six leg bones, so casting does not restart or freeze the gait. Full-body hit, jump, dodge and defeat temporarily own the legs. Primary casts alternate palms; confirmed events enter the release pose to agree with the spell already emitted by the server. Local pre-confirmation windup remains visual only. A new authored gait and stable arm orientation remove wrist roll discontinuities. The short ability buffer retains a near-ready tap for at most 180 ms, only when cooldown has at most 150 ms left. Long cooldowns, expired taps, menus and invalid/dead states do not produce delayed actions. Server rules and protocol are unchanged.

Verification adds imported attachment counts, independent gait ownership across two actors, phase preservation during alternating casts, full-body hit ownership, positive/expired/long-cooldown input-buffer cases and per-frame joint continuity with a deliberately broken negative control. Eighteen Node tests and 79 native assertions pass. Actual native render checks include all elements, full-body/detail views, both quality tiers and a live four-client viewport. The motion MP4 is a scripted solo Godot capture, without audio, not a network recording or device benchmark.

Poco Balanced still caps at 1280×576 on a 2400×1080 display, with adaptive scaling down to 960 pixels wide; High/30–60 FPS and visual/audio caps are retained. There is no physical Android device connected, so sustained FPS, heat, battery and touch comfort remain unverified. Full photoreal art, articulated finger/face animation and exact reel choreography are not achieved. Instagram remained inaccessible during this pass.

![Native 0.5 face and hands](evidence/godot-character-detail-0.5.png)
[Actual motion preview](evidence/godot-motion-0.5.mp4)

For the 0.5 recording, use `record_motion.gd -- --frames=/tmp/your-task-frames` with `--fixed-fps 60`, then encode `frame%04d.jpg` at 60 FPS with ffmpeg. The helper captures the actual viewport after a forced draw. This avoids duplicate HUD pixels observed in the Movie Maker recording on this Mac. JPEG frames are intermediate capture artifacts, not generated imagery. The resulting video is scripted/offline and its 60 FPS encoding is not a runtime-performance measurement.
