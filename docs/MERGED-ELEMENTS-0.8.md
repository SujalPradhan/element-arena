# Distinct element models merged with current combat

20 December 2026. The user explicitly requested merging the character work and pushing the combined source. The existing foot planting, transitions, casts, guard, hit reaction and hand work from a826fa3 was already merged. The remaining commit cfe2dfc adds separate bodies, hair, faces, outfits and generated textures for all four elements, plus source parameters, provenance, captures and tests.

![Actual merged native lineup](evidence/merged-elements-0.8/lineup-idle.png)

From left: muscular fire with a red mohawk and crossed straps; lean air with a silver ponytail and pale outfit; water with short hair and a woven teal tunic; broad earth with a beard, leather armour and boots. These are generated Ara/MakeHuman characters, with the existing MIT/CC0 notices retained.

The merge preserves the current guarded fire, flowing water, kick-based air and low earth animations. Each distinct model is rebaked with the original 13 generic clips and its own 10 style clips. The fallback model retains all 53 clips. Unused styles are omitted from the per-element models, retaining the existing 12 MB model limit. Per-element runtime aliases, planted feet, limb trails, corrected keyboard/touch basis and camera/audio/haptics remain intact. No combat rules, networking or arena changes were introduced by this merge.

26 Node tests pass, covering model hashes, shared rigs, skin weights, budgets, the exact required animation sets, ready-pose recovery and quaternion continuity. 91 native checks pass, including four real clients using public WSS, authoritative damage and reconnect. 66 integration checks pass, including the reversed-control negative control, all four actual model paths, an elevated air kick, limb selection and bounded feedback. Godot import completes. The lineup and four portraits are actual Metal Mobile renders of this merged source, not photographs or phone captures. See [verification record](evidence/merged-elements-0.8/checks.json).

Public installers and the GCP runtime remain the previously verified 0.8 build from 7a7e1e3. These distinct models are source-only in this merge pass. No new APK/Mac export, deployment, physical Poco installation, GPU-memory or sustained-performance check is claimed. Water's face remains underlit; clothing has no secondary simulation. The original branch's size, motion and memory estimates are historical in CHARACTER-ELEMENTS-0.8.md and must not be treated as final device measurements.

Source merge conflicts were reconciled in the generator, actor recording argument and generated engine report. The generator combines both branches rather than replacing either's functionality. The working character checkout was left untouched. Issue updates remain drafts; this request authorizes pushing source only.
