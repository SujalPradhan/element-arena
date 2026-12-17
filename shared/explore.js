import {
  createWorld,
  makePlayer,
  resetPlayers,
  cleanInput,
  stepWorld,
  act,
  publicPlayer,
  ELEMENTS,
} from "./game.js";
export function createExploreSession(element = "air", name = "Explorer") {
  const world = createWorld(),
    player = makePlayer(
      "explorer",
      name,
      Object.hasOwn(ELEMENTS, element) ? element : "air",
      0,
    );
  world.players = [player];
  resetPlayers(world.players);
  player.x = 3;
  player.z = 6;
  player.charge = 100;
  return {
    player,
    world,
    input(message) {
      if (message.type === "input") player.input = cleanInput(message);
      if (message.type === "action") {
        if (Number.isFinite(message.aim)) {
          player.aim = message.aim;
          player.input.aim = message.aim;
        }
        return act(world, player, message.action);
      }
      if (
        message.type === "select" &&
        Object.hasOwn(ELEMENTS, message.element)
      ) {
        player.element = message.element;
        player.cooldowns = {
          primary: 0,
          heavy: 0,
          skill: 0,
          dash: 0,
          ultimate: 0,
        };
      }
    },
    step(dt) {
      if (!player.alive) {
        resetPlayers(world.players);
        player.x = 3;
        player.z = 6;
        world.walls = [];
        world.zones = [];
        world.projectiles = [];
      }
      player.energy = 100;
      player.charge = 100;
      stepWorld(world, Math.min(dt, 0.05));
    },
    snapshot() {
      return {
        mode: "explore",
        phase: "playing",
        code: "EXPLORE",
        host: null,
        round: 0,
        deadline: 0,
        now: Date.now(),
        winner: null,
        champion: null,
        players: [publicPlayer(player)],
        projectiles: world.projectiles,
        effects: world.effects,
        walls: world.walls,
        zones: world.zones,
        events: world.events.slice(-30),
      };
    },
  };
}
