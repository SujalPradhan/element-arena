# Local effects and lighting pass for 0.8

19 December 2026. Status: implemented, checked and committed locally for integration. Not deployed, not exported as a new installer, and not a complete implementation of the user's movement recording. The public build remains 0.7.

[16-second effects preview](evidence/godot-vfx-work-0.8.mp4) shows the existing 0.7 character with the new effects. It is actual Godot Metal Mobile rendering on Mac, fixed at 60 simulation steps/second for capture, without audio. It is not a real-time FPS demonstration or phone test.

## Visible changes

Spell trails follow recent world-space projectile positions, including direction changes, rather than rotating a static ribbon around the projectile. The trail tapers and fades with age. When the authoritative projectile disappears, its core is removed immediately and only the cosmetic trail retires for up to 200 ms. Teleports clear history so they cannot draw a streak across the arena.

Each trail uses one dynamic surface, at most 12 position samples and 24 vertices. Retired effects remain within the existing object limit and give their slot to a new active spell when the cap is reached. Clearing the scene and switching quality continue to bound the effect count. No extra lights, higher resolution, enlarged particle budgets or new third-party assets were added.

The visible sky sun now takes its direction from the directional light, aligning the environment highlight with the shadows. Brass floor accents are less bright. Shader/mesh sources retain the project MIT license.

## Checks and evidence

- All 91 existing native assertions pass, including four actual Godot WSS clients and the existing controls, damage, reconnect and projectile interpolation checks. The report is evidence/godot-vfx-work-native.json. The deployed 0.7 evidence files were preserved separately.
- Eleven dedicated headless geometry/lifecycle checks pass: finite/bounded trail vertices, curved history, teleport reset, retiring/reappearing ids, expiry without further snapshots, active-spell priority at the cap, clear and sky/light alignment. The light check also rejects the previous mismatched direction. See evidence/godot-vfx-work-checks.json.
- Actual native screenshots and the movie cover air, water, earth and fire with primary, heavy, skill and ultimate actions. GPU shader loading and visible output were inspected separately from the headless geometry checks.
- A short capped M4 four-client render recorded 16.662 ms median / 17.390 ms p95, 157 draw calls, 1280×720, scale 1. See evidence/godot-vfx-work-multiplayer.json and its PNG. This is one Mac viewport with automated clients, not four physical phones or a Poco performance claim.

Reproduce the focused checks with Godot 4.8:

```sh
"$GODOT_BIN" --headless --path godot --script res://tests/check_vfx.gd
"$GODOT_BIN" --path godot --rendering-method mobile --rendering-driver metal --fixed-fps 60 --script res://tests/record_vfx.gd -- --frames=/tmp/element-vfx08-frames
```

Encode the resulting 960 JPEG frames at 60 FPS. Frame-time measurements use the separate normal-time multiplayer renderer, never the fixed-step movie.

## Remaining integration

Claude owns character geometry, rigging and animation in `../element-arena-character`, branch `character/motion-0.8`. This effects pass does not modify `bender.gd`, fighter assets/parameters, the character generator, shared character tests or Claude's worktree. No server, protocol, cooldown, damage or input rules changed.

The four distinct movement styles and their hand/foot release timing are not integrated yet. Once the character pass is ready, compare the combined game against USER-MOTION-REFERENCE-2026-12-19.md and align hand/foot accents with those animations while retaining authoritative spell timing. Element assignment was not explicit in the recording. Physical Poco installation/performance/heat testing and the separate installer-hosting fix remain outstanding. Nothing was pushed or posted to GitHub.
