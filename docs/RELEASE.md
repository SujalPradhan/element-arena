# Native preview release

The Android-first Godot 4.8 preview is built locally. Android arm64 debug-signed APK and unsigned Apple Silicon Mac archive are ready; exact sizes and SHA-256 hashes are in `docs/evidence/godot-build.json`. The GCP download-page update is being deployed and will be verified before reporting it live.

The current public room server is https://element-arena-1028298736805.us-central1.run.app. Four real Godot protocol clients passed join/start/damage/reconnect against it. A three-round match, champion, host migration and rematch passed in the separate public protocol check.

This is an early native port. Android physical install/performance/comfort are unverified; iOS was not built because full Xcode/signing is unavailable. Art, animation and VFX remain below the requested final fidelity. Rooms remain ephemeral and single-instance. No rollback traffic switch has been tested.

The source and GitHub ticket drafts remain local under the user's latest no-push/no-post instruction. A deployed artifact is not a claim that its source was pushed.
