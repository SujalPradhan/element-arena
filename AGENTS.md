# Element Arena working context

Read README.md, docs/HANDOFF.md, docs/TOOLCHAIN-ASSESSMENT.md, docs/GRAPHICS-TARGET.md and the current GitHub tickets before changing the project.

The goal is a visually rich four-player elemental combat game that friends can join through a browser invite. The original combat reel is the gameplay reference. The additional reels are tooling references, not proof of a combined working stack.

Use Sculta for geometry authoring. Do not introduce Blender. Foundry is a read-only reference for this project, not a repository to modify. Retain `.sculta` sources and generated assets with their provenance. Verify rigging, material preservation, coordinate systems and runtime compatibility separately.

The current milestone is an Android-first native Godot port, with iOS secondary. The user explicitly approved changing engines and delegated the final engine choice. Use Godot 4.8, GDScript and the Mobile renderer. Sculta supplies the temple assets. The current native character is a complete Ara/MakeHuman textured human; the old BoneDry/native primitive figure is a historical/browser asset. The user rejected that old figure and explicitly narrowed the current work to graphics. Target the Poco X5 Pro in landscape; retain the authoritative Node/GCP room server and existing browser preview for cross-play. See docs/GODOT.md for the native build and verification record.

The global default keeps GitHub/Slack publishing manual. The user explicitly authorized merging the character branch and pushing the current combined source on 20 December 2026. That exception covers this source push; issue comments and Slack posts remain drafts. GCP preview deployments remain authorized by the earlier explicit request. Do not expose credentials or change unrelated services/account settings.

Record each issue's acceptance criteria, dependencies, changed files, verification, known failures and next action. Link relevant commits and deployment URLs. Distinguish local/simulated/browser/physical-device/live checks and built/pushed/deployed states. Never call an unrun check passed.

Use concise human writing and no em dashes. No attribution footers in code, commits or PRs. The project source uses MIT with Copyright (c) 2026 Sujal Raj Pradhan; dependencies/assets retain their own licenses.
