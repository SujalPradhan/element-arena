# Element Arena

A four-player elemental arena game for the browser. The intended visual target is a detailed, effects-heavy 3D game based on the supplied combat reference.

**Current milestone: tools and engine assessment.** The existing game is an early networking and controls prototype. Its procedural characters, lighting, effects, and invented combat tuning do not establish the requested visual fidelity or an exact reproduction of the reference.

- [Tools and engine assessment](docs/TOOLCHAIN-ASSESSMENT.md)
- [Reference inventory](docs/REFERENCES.md)
- [Graphics acceptance criteria](docs/GRAPHICS-TARGET.md)
- [Current state and handoff](docs/HANDOFF.md)
- [Sculta probe results](docs/evidence/sculta-probe/result.json)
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

The web bundle and WebSocket server must be hosted together or routed consistently. A static GitHub Pages deployment alone cannot run multiplayer rooms. No public deployment exists yet.

## Asset workflow

Use Sculta for authored geometry. Foundry demonstrates a compatible Sculta + Three.js workflow. Keep source `.sculta` files and generated GLBs together. Character rigs and animation need a separate verified pipeline. Blender is excluded by the project direction.

The project source is MIT licensed. Third-party tools and assets retain their own licenses. Sculta is currently a development dependency used for the isolated export probe; it is not imported into the game client.
