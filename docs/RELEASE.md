# Godot native preview release

Deployed and verified 17 December 2026.

- Download page: https://element-arena-1028298736805.us-central1.run.app/native.html
- Android arm64 test APK: https://element-arena-1028298736805.us-central1.run.app/downloads/element-arena-android.apk
- Apple Silicon Mac preview: https://element-arena-1028298736805.us-central1.run.app/downloads/element-arena-macos.zip
- Browser exploration: https://element-arena-1028298736805.us-central1.run.app/?explore=1
- Cloud Run service/revision: `element-arena` / `element-arena-00002-w76`, us-central1, 100% traffic.
- Deployed runtime source: local commit `73f09d539a665570149bcf209e03bdafd131bccd`, confirmed by `/health`.

The public APK and Mac ZIP were downloaded and SHA-256 checked against the verified local artifacts. Correct download MIME types and a missing-APK 404 were checked. See [live download evidence](evidence/godot-downloads-live.json) and [exact package hashes](evidence/godot-build.json). Android APK signatures pass; a deliberately modified package fails the same verifier. The exported Mac app launched locally.

Post-deployment checks passed: four real Godot clients joined the public room server, host authority/start, authoritative damage and same-identity reconnect. A separate public protocol check completed three rounds, shared champion, host migration, lobby and rematch on this exact source revision. These were automated clients, not four physical phones. Headless simulated-touch/native UI checks and actual Metal Mobile Mac screenshots/frame data are recorded in [GODOT.md](GODOT.md).

This is an early native port. Physical Android installation, sustained phone performance and touch comfort are unverified. iOS was not built: full Xcode/signing is unavailable. Native art, animation, effects and audio still need work to reach the requested final fidelity. The Mac archive is unsigned and not notarized; the APK is debug-signed for testing. Packaging-tool warnings are recorded in GODOT.md. Rooms are ephemeral and limited to one Cloud Run instance. No rollback traffic switch was tested.

Source changes and ticket drafts are committed locally, not pushed or posted to GitHub, following the latest global user instruction. The later release-evidence commit changes documentation and staging/verification helpers; runtime code remains the revision listed above. GCP deployment was explicitly authorized earlier.

After a fresh checkout, export the native archives and run `node tools/stage-native.mjs` before deployment. Large native archives are Git-ignored. Run `node tools/verify-downloads.mjs https://SERVICE_URL` after deployment to catch missing or mismatched packages.


## 0.3 update prepared

The native 0.3 packages are rebuilt and signed/verified locally. New materials/sky/water/elemental effects, a Sculta boulder, two-thumb aim/cast, stretched-HUD alignment, hit reactions/feedback and spatial audio are implemented. Fifteen Node tests and the expanded native/live checks pass. Screenshots cover each element and both graphics tiers. Publishing the new packages and verifying the live hashes is the next release step. The previous live-deployment details above remain the 0.2 checkpoint until that verification completes.
