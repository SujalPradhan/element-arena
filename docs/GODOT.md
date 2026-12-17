# Godot native preview

Public downloads: https://element-arena-1028298736805.us-central1.run.app/native.html

Updated 17 December 2026. Engine: Godot 4.8 stable, official `6b1d9928d`. Native project: `godot/project.godot`. The first device target is Poco X5 Pro, Android arm64, landscape. iOS is secondary. The latest user instructions delegated the engine choice and approved mobile work, superseding the earlier desktop-only direction.

## Decision

Choose Godot with GDScript and its Mobile renderer. It imports the existing Sculta/BoneDry GLBs, runs natively on the user's M4 MacBook Air, has native multitouch input, and can use the current authoritative WSS backend. This avoids moving the room simulation or maintaining a second combat rules implementation for multiplayer. Godot is a better fit for this native mobile iteration than expanding the browser client. A change of engine alone does not establish better controls or finished graphics.

POCO lists a Snapdragon 778G and Adreno 642L for the X5 Pro. Treat it as a mobile performance target, not as a desktop graphics budget. Start at Balanced, with 0.75 internal 3D scale, 60 FPS cap and a bounded scene/effect count. High enables glow, 2x MSAA and full render scale. Neither setting has been benchmarked on a physical Poco. The phone's 120 Hz display is not a promise of 120 FPS gameplay.

Sources: [POCO specifications](https://www.po.co/global/product/poco-x5-pro-5g/specs/), [Godot renderer guide](https://docs.godotengine.org/en/stable/tutorials/rendering/renderers.html), [Android export](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_android.html), [iOS export](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_ios.html).

## Implemented

- Sculta island, gateway, pillars, braziers, earth wall, ice lance and costume GLBs. Original sources remain in `assets/sculta`. `tools/sync-godot-assets.mjs` copies and independently hashes the runtime GLBs.
- Real skinned BoneDry character, eight clips and Sculta costume attachments on named bones. There are no Blender dependencies.
- Stone shading, animated water, reflection probe, directional shadows, sky/fog, vegetation, banners and elemental visual effects. This remains an early stylized port, below the requested final fidelity.
- Solo Explore with walking, aiming, abilities, all four elements and automatic respawn. No room/server is needed for this mode. Its effects are a local preview, not the authoritative multiplayer simulation.
- Native WebSocket client using the existing Cloud Run server. Room codes, four-player cap, host start, authoritative damage/rounds, target lock, reconnect and return-to-lobby use the existing protocol.
- Left thumbstick plus independent right-side touch controls, right-side camera drag, hold CAST/GUARD, jump/dodge/abilities, on-screen element switching in Explore and graphics settings. Mouse/keyboard support remains available for comparison.
- Android debug-signed arm64 APK and unsigned Apple Silicon Mac archive. Engine and project license notices are included, with an in-game credits/license view.

## Run and build

Open `godot/project.godot` in Godot 4.8 and press Play. The downloaded editor is at `../../work/tools/godot/Godot.app` relative to this repository. It was verified against the official release SHA-512 before execution. The official export-template archive was also checksum verified.

```sh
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

## Checks performed

- Godot asset import and runtime start; all eight character clips and costume attachments imported. The body has no UVs, so tangent generation is disabled for that GLB; no tangent-dependent body material is used.
- Headless native tests: invalid actions/elements, movement, all element skills/heavies, respawn, home/explore/exit, real skin/clips, material merging, simulated two-finger movement/cast, independent release, menu input reset, element changes.
- Four actual Godot WebSocket clients connected to the public GCP endpoint: room join, host restriction/start, authoritative damage and same-identity reconnect. Forced reconnect can print an mbedTLS close warning; recovery and identity checks passed.
- Actual Metal Mobile render on M4, one explorer, 240 measured frames after warm-up: approximately 16.7 ms median. A separate four-client live render also showed approximately 16.7 ms median at a 1280×720 logical viewport, 0.75 3D scale. The solo phone-layout check uses a 1600×720 logical viewport to match the Poco aspect ratio. This is capped frame pacing from short Mac runs, not a GPU capacity claim or a phone benchmark. See the raw JSON for p95 and draw calls.
- Exported Mac app launched directly from the generated app bundle. Android APK signature verified. A deliberately modified copy was rejected by the same verifier. `aapt2` parsed the package, landscape orientation, internet permission and Mobile renderer metadata. Its template reports a dangling unused themed-icon resource warning; legacy `aapt` also rejects a feature attribute type while `aapt2` parses it. These do not substitute for installing the APK on a phone.
- Existing Node suite: 14 tests pass, production web build passes. Separate public protocol check completed a three-round match, shared champion, host migration, lobby and rematch.

Evidence: [native checks](evidence/godot-checks.json), [solo frame data](evidence/godot-render.json), [four-client rendered frame data](evidence/godot-multiplayer.json), [build hashes](evidence/godot-build.json), [APK verifier negative control](evidence/godot-apk-integrity.json), [public protocol](evidence/live-protocol.json), [hosted download hashes](evidence/godot-downloads-live.json).

![Native Godot exploration](evidence/godot-explore.png)

## Acceptance still required

Install and launch the APK on the Poco X5 Pro. Exercise move/look/cast simultaneously, menu/background/resume, edge respawn, graphics changes and a full four-person match over separate internet connections. Compare enjoyment and camera comfort against the laptop build using the same map and abilities. Run a sustained 10–15 minute fight and record frame time, temperature, battery and device/OS version. Current automated touch checks cannot establish comfort or thermal stability.

The port does not yet reproduce the browser's complete shader/post-processing art or audio, nor the original reel's unknown animation/combat tuning. Real cloth, ragdolls, finger articulation, persistent/scaled rooms and final high-fidelity art remain unfinished. Do not call this final parity or mobile performance validated.
