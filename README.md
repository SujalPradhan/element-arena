# Element Arena

A four-player elemental arena game for the browser. The intended visual target is a detailed, effects-heavy 3D game based on the supplied combat reference.

**Current milestone: Android-first Godot native preview, with iOS secondary.** The user selected the Poco X5 Pro as the first device target and approved the engine change. See [Godot builds, controls and checks](docs/GODOT.md).

**Browser checkpoint:** The game now includes a modeled temple, skinned animated wardens, reflective water, contact shadows, layered clouds, elemental effects and graphics settings. Combat tuning remains original to this preview; it is not an exact reproduction of the reference.

- [Godot native preview](docs/GODOT.md)
- [Latest source: distinct element models and movement styles](docs/MERGED-ELEMENTS-0.8.md)
- [Deployed combined graphics and motion preview](docs/COMBINED-0.8.md)
- [Character source research and comparison](docs/GRAPHICS-RESEARCH-0.6.md)
- [Tools and engine assessment](docs/TOOLCHAIN-ASSESSMENT.md)
- [Reference inventory](docs/REFERENCES.md)
- [Graphics acceptance criteria](docs/GRAPHICS-TARGET.md)
- [Current state and handoff](docs/HANDOFF.md)
- [Sculta probe results](docs/evidence/sculta-probe/result.json)
- [Asset provenance](docs/ASSET-PROVENANCE.md)
- [GCP deployment](docs/DEPLOYMENT.md)
- [Work tickets](https://github.com/SujalPradhan/element-arena/issues)

## Run the prototype locally

Requires Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`, choose a name and element, create a room, and copy the invite. The invite uses the computer's LAN address when the host opens localhost. It works for other devices on the same network while this server runs. Internet play needs a deployed server.

A room holds two to four human players. Only the host starts a match. The prototype uses last-survivor rounds and a first-to-three match format. These are prototype rules, not verified rules from the reference game.

Controls: WASD to move, hold left mouse to cast, Q for heavy attack, E for the element skill, right mouse to guard, Shift to dodge, Space to jump, R for the charged ultimate, Tab to select a target. Drag the arena to aim freely. Touch controls are implemented but have not been checked on a physical phone.

## Verify

```sh
npm test
```

The suite checks model imports/UVs/skins/clips and authoritative combat/network behavior, including malformed actions, host control, room limits and reconnects.

## Verify the Sculta toolchain

```sh
npm run probe:sculta
```

This creates a small four-part modeling sample, exports GLB and PNG, checks dimensions and materials, and imports the GLB with Three.js. It also rejects a deliberately swapped axis expectation and a deliberately invalid Sculta operation, then checks that the failed operation did not alter the previous scene. This is a toolchain check, not a game-performance test.

## Build

```sh
npm run build
NODE_ENV=production npm start
```

The web bundle and WebSocket server must be hosted together or routed consistently. A static GitHub Pages deployment alone cannot run multiplayer rooms. The deployment record and public URL are maintained in docs/RELEASE.md once the live checks pass.

## Asset workflow

Use Sculta for authored temple geometry. Foundry demonstrates a compatible Sculta + Three.js workflow. Keep source `.sculta` files and generated GLBs together. Native 0.6 uses a complete Ara/MakeHuman textured human with skinned garments, hands and ten clips. The earlier BoneDry figure remains in the browser and historical previews. See [current character workflow](docs/GRAPHICS-RESEARCH-0.6.md) and [asset provenance](docs/ASSET-PROVENANCE.md). Blender is excluded by the project direction.

The project source is MIT licensed. Third-party tools and assets retain their own licenses. Sculta is an offline development dependency for asset builds; it is not imported into either game client.
