# Source integration, 20 December 2026

The distinct element models from cfe2dfc are merged with current styles, effects and corrected controls for the user's explicitly authorized GitHub push. See [merged model verification](MERGED-ELEMENTS-0.8.md). This pass does not replace the hosted installers or the deployed runtime recorded below. Phone installation, GPU memory and sustained performance with the four new models remain unverified.

---

# Combined Godot preview 0.8

Deployed and verified 19 December 2026. Cloud Run revision `element-arena-00008-472`, us-central1, serves 100% of traffic. Runtime source `7a7e1e3dbd7054ae9517865b65377a58a52b70d6` is confirmed by public health, protocol and download checks. Source and ticket drafts remain local, not pushed or posted.

- [Download Android or Mac](https://element-arena-1028298736805.us-central1.run.app/native.html), [40-second silent native preview](https://element-arena-1028298736805.us-central1.run.app/downloads/godot-motion-0.8.mp4).
- Complete public APK, Mac archive, MP4 and PNG GETs match local byte counts and SHA-256. Missing-file 404 and MIME checks pass. See evidence/godot-downloads-live.json. This resolves the previous large-installer HTTP 500 failure.
- Automated Chrome checks show the page at phone and desktop widths, download the APK through its actual button and verify its hash, then play the hosted movie. See evidence/combined-0.8/browser-live.json and its screenshots. These are desktop-browser checks, not Android installation.
- Post-deployment 91 native assertions and 62 combined controls/style/feedback checks pass. Four real Godot WSS clients verify shared rooms, authoritative damage and identity-preserving reconnect. Separate public protocol clients complete three rounds, a shared champion, host migration and rematch against this exact source. See evidence/godot-checks.json, godot-combined-checks.json and live-protocol.json.
- Local 21 Node tests and 11 VFX checks pass. APK integrity accepts the original and rejects a deliberately modified package; the update certificate is consistent with 0.7. The final unsigned Mac app launches with Metal Mobile and is open locally.
- Short normal-time M4 four-client rendering measures 16.662 ms median / 18.030 ms p95 over 240 frames at 1280×720, scale 1, 158 draw calls. This is one rendered Mac viewport and automated guests, not four physical phones.
- The follow-up evidence commit changes reports/documentation only. Runtime source remains the hash above.

Claude's foot planting and character polish are merged with world-space spell trails and corrected lighting. The combined build adds all four authored movement personalities from the user's reference: guarded fire, flowing water, confident air kicks and low earth sweeps/ground slam. Mirrored keyboard/touch movement is corrected. Skills add limb trails, bounded camera response, stronger spatial sound and optional Android haptics. Combat authority/rules and cooldowns remain unchanged. [Implementation and limits](COMBINED-0.8.md).

Android code 7 / 0.8.0-preview is debug-signed arm64; Mac is unsigned Apple Silicon. The installer-serving fix streams large files, with local >32 MiB integrity checks and complete public installer hashes passing. Physical Poco installation, sustained performance, speaker/haptic feel and thermal behavior are unverified; iOS remains unbuilt. The movie is scripted fixed-step Mac rendering without audio, not a physical-phone or real-time FPS claim.

---

# Godot graphics and motion preview 0.7

Graphics media deployed and verified 19 December 2026. Cloud Run revision `element-arena-00007-d5n`, us-central1, 100% traffic. Runtime source `0d26ea05a566f0c00a13cc39d69261dec8781250`, confirmed by public health and protocol checks. Source and ticket drafts are not pushed or posted.

- [24-second graphics and motion video](https://element-arena-1028298736805.us-central1.run.app/downloads/godot-motion-0.7.mp4), [current close-up](https://element-arena-1028298736805.us-central1.run.app/downloads/godot-character-detail-0.7.png), [preview page](https://element-arena-1028298736805.us-central1.run.app/native.html).
- Hosted MP4 and both current PNGs match local full-file SHA-256 and byte counts. Page version, MIME types and missing-file 404 pass. See evidence/godot-graphics-live.json. This explicitly excludes APK/Mac delivery; evidence/godot-downloads-live.json records that separate failure.
- Post-deployment 91 native assertions pass, including four real Godot WSS clients, authoritative damage and reconnect. Independent public clients complete three rounds, shared champion, host migration, lobby and rematch against this exact source. See evidence/godot-checks.json and evidence/live-protocol.json.
- The evidence commit after deployment changes reports/documentation only. Runtime source remains the hash above.

Graphics-only changes: continuous ready-to-ready palm actions, confirmations without skipped animation, lateral/backward gait, render-rate spell interpolation, softer fire, lit water cores, restrained ground ripples, cloth banners and revised lighting. See [actual visuals and verification](GRAPHICS-MOTION-0.7.md). Controls, combat rules, protocol and browser art remain unchanged.

20 Node tests and 91 native assertions pass. Actual Metal Mobile captures include all four elements and four automated WSS clients. Short capped M4 four-client frame pacing: 16.661 ms median / 17.209 ms p95, 159 draw calls, 1280×720, scale 1. This is not physical Poco performance. The 24-second fixed-step MP4 is scripted local rendering, including scripted hit/defeat reactions, without audio.

Android debug-signed arm64 code 6 / 0.7.0-preview and unsigned Apple Silicon Mac export locally; Mac launches and APK integrity rejects a deliberately modified copy. Package hashes are in evidence/godot-build.json. Public installer downloads remain blocked by the earlier Cloud Run delivery limit; the server-streaming change has not been approved or applied. The preview page offers graphics media rather than broken download buttons. Physical Poco installation, sustained performance/heat, touch comfort, iOS and final visual acceptance remain open.

---

# Previous Godot native preview 0.6

Deployed 18 December 2026 to `element-arena-00006-8fq`, us-central1, 100% traffic. Runtime source `60344ed2ee9a4721dceb1f7e50bcb4bcbe0d7eae`, confirmed by public health and match checks.

- [Current graphics video](https://element-arena-1028298736805.us-central1.run.app/downloads/godot-motion-0.6.mp4), [comparison](https://element-arena-1028298736805.us-central1.run.app/downloads/godot-character-comparison-0.6.png) and [close-up](https://element-arena-1028298736805.us-central1.run.app/downloads/godot-character-detail-0.6.png) are live.
- The download page is live, but **APK and Mac GET downloads return HTTP 500**. Both packages now exceed Cloud Run's [32 MiB non-streamed HTTP/1 response limit](https://docs.cloud.google.com/run/quotas). HEAD succeeds and is insufficient validation. The full-download verifier caught this. Do not call package delivery passed.
- A minimal large-file streaming fix in server.js is proposed in DOWNLOAD-STREAMING-PROPOSAL.md. User approval was requested under the explicit scope rule before modifying another component.
- Post-deployment all 81 native assertions pass, including four real Godot WSS clients, authoritative damage and same-identity reconnect. Independent public protocol clients complete a three-round match, shared champion, host migration, lobby and rematch against this exact source. See evidence/godot-checks.json and evidence/live-protocol.json.

Graphics-only replacement of the native figure with a complete Ara/MakeHuman textured human, skinned clothing and fingers. Revised poses and continuous upper/leg animation, render-rate facing, closer camera, balanced ambient light, 2x MSAA and textured distant rocks. Controls, authoritative combat and browser art are unchanged. [Actual comparison and source research](GRAPHICS-RESEARCH-0.6.md).

Android debug-signed arm64 code 5 / 0.6.0-preview: 36,299,608 bytes. Unsigned Apple Silicon Mac ZIP: 37,657,186 bytes. Both export; Mac launches, Android signature passes and a deliberately modified copy fails. [Artifact hashes](evidence/godot-build.json).

Twenty Node tests and 81 Godot assertions pass. Actual Metal Mobile rendering covers each element, close-up and four automated WSS clients. Short M4 four-client frame pacing: 16.658 ms median, 17.377 ms p95, 156 draw calls, 1280×720 scale 1, capped at 60 FPS. The MP4 is 15-second scripted solo footage, not a network or phone benchmark.

Physical Poco installation, sustained FPS, heat and touch comfort remain unverified. iOS remains unbuilt. New art is for user review, not claimed final photorealism or exact reel parity. Source and ticket drafts remain local; nothing is pushed or posted to GitHub.

---

# Previous Godot native preview 0.5

Deployed and verified 18 December 2026.

- Download page: https://element-arena-1028298736805.us-central1.run.app/native.html
- Motion preview: https://element-arena-1028298736805.us-central1.run.app/downloads/godot-motion-0.5.mp4
- Cloud Run revision: `element-arena-00005-f67`, us-central1, 100% traffic.
- Runtime source: `6bac831f0ff8a455fca598266e5a9556ddd4c7e4`, confirmed by public health/protocol responses.
- Public APK, Mac archive and MP4 byte counts and SHA-256 match the verified local artifacts. MIME types, current download-page version and missing-APK 404 pass. See [hosted verification](evidence/godot-downloads-live.json) and [local hashes](evidence/godot-build.json).
- Post-deployment 79 native checks pass, including four real Godot WSS clients, authoritative damage, same-identity reconnect and RTT. Separate automated protocol clients completed three rounds, shared champion, host migration, lobby and rematch against this exact source. See [native report](evidence/godot-checks.json) and [public match](evidence/live-protocol.json).
- A short four-client native Metal Mobile render on M4 recorded 16.673 ms median / 17.487 ms p95 at the 60 FPS cap, 1280×720 and scale 1.0. This is one rendered Mac viewport with automated clients, not four physical phones or a Poco performance claim. See [raw render report](evidence/godot-multiplayer.json).

The evidence commit after deployment changes documentation/reports only; runtime remains the source above. No GitHub push or issue post was made.

This update replaces primitive face/hands with anatomical CC0 source geometry prepared through Sculta, fits the clothing more naturally and refines skin/fabric shading. Alternating palm casts preserve a continuous independent leg gait. Stable arm frames remove an abrupt wrist roll, while confirmed spell events enter the release pose. A short ability buffer accepts near-ready taps without changing server cooldowns or combat rules.

Android version code 4 / `0.5.0-preview` is debug-signed; Apple Silicon Mac is unsigned. Eighteen Node tests and 79 Godot assertions pass. Asset/clip tests include frozen-joint and rotation-jump negative controls; native tests cover multi-actor animation ownership and buffer failures. Actual Metal Mobile rendering covers the model, every element and a four-client public match viewport. The MP4 is scripted local Explore without audio. These checks do not establish Poco installation, sustained FPS, heat or comfort. Art remains below full photoreal fidelity, face/fingers are not individually animated and exact reel timing cannot be checked while Instagram is inaccessible. iOS remains unbuilt.

Source/ticket drafts remain local for the user to publish. GCP preview deployment is authorized. See ASSET-PROVENANCE.md for the pinned external anatomy source and license.

---

# Previous Godot native preview 0.4

Deployed and verified 18 December 2026.

- Download page: https://element-arena-1028298736805.us-central1.run.app/native.html
- Motion preview: https://element-arena-1028298736805.us-central1.run.app/downloads/godot-motion-0.4.mp4
- Cloud Run revision: `element-arena-00004-kkw`, us-central1, 100% traffic.
- Deployed source: `bbcffb794fc8497015d0d758555a17f4724ca57f`, confirmed by public health/protocol responses.
- APK, Mac archive and MP4 byte counts/SHA-256 match the verified local files; HTTP MIME types and missing-APK 404 pass. See [hosted hashes](evidence/godot-downloads-live.json).
- Post-deployment 68 Godot checks pass, including four actual Godot WSS clients, damage, same-identity reconnect and real RTT. Separate public protocol clients completed three rounds, shared champion, host migration, lobby and rematch. See [native checks](evidence/godot-checks.json) and [public match](evidence/live-protocol.json). These are automated clients, not four physical devices.

Native 0.4 adds an original human face/hands, shaped clothing and custom idle/cast/guard motion with planted feet. Added interpolated-actor shoulder camera, pillar/wall avoidance, local cast anticipation, overhead name/health, physical-pixel limits, adaptive mobile resolution, 30/60 FPS and diagnostics. Server combat rules/protocol remain unchanged. A 15-second actual scripted Godot MP4 is included on the download page.

Android debug-signed arm64 version code 3 / `0.4.0-preview` and unsigned Apple Silicon Mac archives are built. Node suite: 17 tests. Godot imported-motion/controls/camera/budget/live-WSS checks pass. APK integrity has a deliberately modified negative control. Render evidence is Metal Mobile on M4, not Poco performance. Final photoreal art, articulated face/fingers, real cloth and exact reel timing remain unfinished; Instagram is currently inaccessible. Physical Poco install, sustained play, heat and comfort are unverified. iOS remains unbuilt.

Source and ticket drafts stay local under the user's latest GitHub instruction. GCP preview deployment is authorized. Native binaries are Git-ignored and staged with `tools/stage-native.mjs`.

---

# Previous Godot native preview 0.3

Deployed and verified 17 December 2026.

- Download page: https://element-arena-1028298736805.us-central1.run.app/native.html
- Android arm64 APK: https://element-arena-1028298736805.us-central1.run.app/downloads/element-arena-android.apk
- Apple Silicon Mac: https://element-arena-1028298736805.us-central1.run.app/downloads/element-arena-macos.zip
- Browser exploration: https://element-arena-1028298736805.us-central1.run.app/?explore=1
- Cloud Run: `element-arena-00003-z9m`, us-central1, 100% traffic.
- Deployed source: `dd6da3b362bdc01b49ec25762b9cd5bfc0767c13`, confirmed by public health and protocol responses.

## Changes

Preserved ceramic/gold/armor/fabric character materials; added richer stone relief, cloud sky, water and a Sculta fractured boulder. Native effects now include wind ribbons, shader flames, water trails, ice, dust and branching lightning. CAST/GUARD support drag aiming while held. Added stretched-phone aim-marker correction, target/hit indicators, hit/dodge/cast reactions and six original spatial sounds with mute. Balanced/High effect limits are 64/96 objects, with eight audio voices. Server combat/round rules and protocol are unchanged.

## Verification

- Fifteen Node tests and the expanded Godot headless checks pass. Native touch checks cover move/aim/cast together, independent finger release, menu reset, repeated-event suppression, phone HUD projection and effect/voice limits. Audio checks reject silence and malformed WAV data; they do not establish speaker balance.
- Actual native Metal Mobile frames cover every element, character materials, both graphics tiers and a four-player public match viewport. Short capped M4 runs remained approximately 16.7 ms median; see raw JSON for p95, viewport and scale. These are not phone benchmarks. Render checks use Dummy audio output, so no listening validation is claimed.
- The exported Mac app launched. Android version code 2 / `0.3.0-preview` exported, its signature passed, and a deliberately modified copy failed the same verifier.
- Public APK/Mac downloads match local byte counts and SHA-256 hashes. Correct MIME types, current download-page text and missing-APK 404 checked. [Live package evidence](evidence/godot-downloads-live.json), [package hashes](evidence/godot-build.json), [signature negative control](evidence/godot-apk-integrity.json).
- Post-deployment four real Godot clients passed join/start/damage/reconnect. Separate public protocol clients passed the four-player cap, host authority, three-round match, shared champion, reconnect, host migration, lobby and rematch against this exact deployed source. These are automated clients, not four physical phones.

## Limits and handoff

Physical Android installation, sustained performance, speaker/headphone balance and touch comfort are unverified. iOS is not built because full Xcode/signing is unavailable. Final art/animation fidelity and full feature parity with the reference remain unfinished. Mac is unsigned/not notarized; Android is debug-signed for testing. Existing packaging-tool warnings are recorded in GODOT.md. Rooms are ephemeral on one Cloud Run instance. No rollback traffic switch was exercised.

Source and ticket drafts are committed locally, not pushed or posted to GitHub under the latest user instruction. The later evidence commit updates documentation/evidence only; runtime source remains the deployed commit above. GCP deployment was explicitly authorized.

Rebuild with the commands in GODOT.md, run `node tools/stage-native.mjs`, then deploy. Native archives are Git-ignored. Run `node tools/verify-downloads.mjs https://SERVICE_URL` afterwards. Previous 0.2 checkpoint: `element-arena-00002-w76`, runtime source `73f09d539a665570149bcf209e03bdafd131bccd`.
