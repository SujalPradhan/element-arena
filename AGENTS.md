# Element Arena working context

Read README.md, docs/HANDOFF.md, docs/TOOLCHAIN-ASSESSMENT.md, docs/GRAPHICS-TARGET.md and the current GitHub tickets before changing the project.

The goal is a visually rich four-player elemental combat game that friends can join through a browser invite. The original combat reel is the gameplay reference. The additional reels are tooling references, not proof of a combined working stack.

Use Sculta for geometry authoring. Do not introduce Blender. Foundry is a read-only reference for this project, not a repository to modify. Retain `.sculta` sources and generated assets with their provenance. Verify rigging, material preservation, coordinate systems and runtime compatibility separately.

The current milestone is a playable Sculta-authored visual upgrade and a public GCP preview. The user authorized this next phase after reviewing the assessment. Retain the existing Three.js runtime and authoritative Node server; deploy a separate bounded single-instance Cloud Run preview. Discuss any larger renderer/hosting replacement before rebuilding around it.

The user explicitly authorized GitHub updates, issues/tickets, pushes and deployments in this conversation. Do not add routine approval gates for those actions. Do not expose credentials. Do not change unrelated projects, cloud services or account settings. Use a separate preview service when deployment work starts.

Record each issue's acceptance criteria, dependencies, changed files, verification, known failures and next action. Link relevant commits and deployment URLs. Distinguish local/simulated/browser/physical-device/live checks and built/pushed/deployed states. Never call an unrun check passed.

Use concise human writing and no em dashes. No attribution footers in code, commits or PRs. The project source uses MIT with Copyright (c) 2026 Sujal Raj Pradhan; dependencies/assets retain their own licenses.
