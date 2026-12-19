# Work tickets

The repository issues are the source of work status. Each issue includes scope, acceptance evidence and a next action.

| Ticket | State at this checkpoint |
| --- | --- |
| [[Iteration 1] Assess engines, Sculta/Foundry reuse, and available deployment tools](https://github.com/SujalPradhan/element-arena/issues/1) | closed |
| [[P0 Graphics] Prove a high-fidelity browser render pipeline before selecting the final renderer](https://github.com/SujalPradhan/element-arena/issues/2) | open |
| [[P0 Animation] Verify a Blender-free character rig and martial-arts animation workflow](https://github.com/SujalPradhan/element-arena/issues/3) | open |
| [[P0 Assets] Establish reproducible Sculta geometry, materials, LOD and collider exports](https://github.com/SujalPradhan/element-arena/issues/4) | open |
| [[P0 VFX] Prototype convincing air, water/ice, earth, fire and lightning effects](https://github.com/SujalPradhan/element-arena/issues/5) | open |
| [[P0 Multiplayer] Validate remote four-player authority, reconnects and complete match journeys](https://github.com/SujalPradhan/element-arena/issues/6) | open |
| [[P0 Deployment] Establish isolated GCP preview, room routing, verification and rollback](https://github.com/SujalPradhan/element-arena/issues/7) | open |
| [[P1 Quality] Set graphics tiers and verify loading, accessibility, touch and GPU budgets](https://github.com/SujalPradhan/element-arena/issues/8) | open |

The latest Android-first Godot work is tracked locally in [GITHUB-DRAFTS.md](GITHUB-DRAFTS.md), ready for the user to publish. Existing issue states above were read without posting updates. See [GODOT.md](GODOT.md) for implementation and remaining physical-device acceptance.

## Local 0.6 checkpoint

Graphics replacement and source research for issues 2, 3, 4 and 8 are prepared in [GITHUB-DRAFTS.md](GITHUB-DRAFTS.md). Twenty Node tests and 81 native assertions pass; new screenshots and a motion preview are available. No issue has been posted or closed. Phone performance and user art acceptance remain open.

## Local 0.7 checkpoint

Graphics and motion changes for issues 2, 3, 5 and 8 are prepared in GITHUB-DRAFTS.md. The 24-second native movie, per-element renders and pixel evidence show the new motion/effects. 20 Node tests and 91 native assertions pass; local Android/Mac builds are prepared. User visual acceptance and physical Poco performance remain open. No GitHub update was posted. See RELEASE.md for the exact deployed stage.

## Combined 0.8 checkpoint

Issues 2, 3, 5, 7 and 8 have a local combined draft in GITHUB-DRAFTS.md. Acceptance for this pass is correctly directed keyboard/touch movement, four video-inspired styles with matching limb effects, stronger skill feedback, and complete hosted installer downloads. COMBINED-0.8.md lists changed behavior, evidence and limitations; RELEASE.md records deployment separately. Claude's animation branch is merged. Physical Poco testing and user visual acceptance remain open. No GitHub issue was posted or closed.

0.8 is now deployed and verified at revision `element-arena-00008-472` from runtime `7a7e1e3dbd7054ae9517865b65377a58a52b70d6`. The complete hosted installers, actual browser APK download/video playback and automated four-player native/public journeys pass. Next action: install version 0.8 on the Poco, review movement/skill feel, measure sustained device performance, then publish the prepared source and issue drafts if desired. These remain local drafts.
