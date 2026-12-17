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
