// The mossling: a small box that walks, jumps, swims in dew and sap, and is stopped by solid blocks
// on each axis in turn. It can be knocked back by a snake or a pest, which on a tree in the sky is a
// real danger. Reach and bodyspace tests let the run decide what a click may dig or place.
import { PLAYER } from './config.js';

export function createPlayer(world) {
  const body = {
    x: 0, y: 0, vx: 0, vy: 0,
    pushX: 0, pushY: 0,
    onGround: false, facing: 1,
    jumpLock: false, coyote: 0, walk: 0, inWater: false,
  };

  function spawn(x) {
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = world.topAt(x) - PLAYER.height - 0.02;
    body.vx = 0;
    body.vy = 0;
    body.pushX = 0;
    body.pushY = 0;
    body.facing = 1;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    }
    return false;
  }

  /** True when the mossling's middle sits in water. */
  function swimming() {
    return world.isWater(Math.floor(body.x + PLAYER.width / 2), Math.floor(body.y + PLAYER.height * 0.5));
  }

  /**
   * Advance one step with `move` (-1, 0 or 1) and whether jump is held. Returns the run's business:
   * whether it is in water this step.
   */
  function update(dt, move, jump) {
    const wasGround = body.onGround;
    body.coyote = wasGround ? 0.1 : Math.max(0, body.coyote - dt);
    const water = swimming();
    body.inWater = water;

    const speed = water ? PLAYER.speed * 0.55 : PLAYER.speed;
    const accel = body.onGround ? 60 : 34;
    const target = move * speed;
    if (body.vx < target) body.vx = Math.min(target, body.vx + accel * dt);
    else if (body.vx > target) body.vx = Math.max(target, body.vx - accel * dt);
    if (move !== 0) body.facing = move;
    if (Math.abs(body.vx) > 0.2) body.walk += dt * Math.abs(body.vx) * 1.5;
    else body.walk = 0;

    if (jump && !body.jumpLock && (body.onGround || body.coyote > 0 || water)) {
      body.vy = -(water ? PLAYER.swimUp : PLAYER.jump);
      body.jumpLock = true;
      body.onGround = false;
      body.coyote = 0;
    }
    if (!jump) body.jumpLock = false;

    body.vy = Math.min(body.vy + (water ? PLAYER.swimGravity : PLAYER.gravity) * dt, PLAYER.maxFall);

    const nx = body.x + (body.vx + body.pushX) * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else body.vx = 0;
    body.pushX *= Math.pow(0.02, dt);

    const ny = body.y + (body.vy + body.pushY) * dt;
    body.onGround = false;
    if (!blocked(body.x, ny)) body.y = ny;
    else {
      if (body.vy + body.pushY > 0) {
        body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
        body.onGround = true;
      } else {
        body.y = Math.ceil(ny) + 0.001;
      }
      body.vy = 0;
      body.pushY = 0;
    }
    if (blocked(body.x, body.y)) body.y -= 0.2; // a block fell onto the mossling

    // Sliding out of the world's sides is handled by the run; the sky below is the void.
    return { water };
  }

  /** Whether a tile is within the mossling's arm's reach. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  function nearCreature(creature) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(creature.x - mx, creature.y - my) <= PLAYER.hitReach;
  }

  /** No placing a block inside yourself. */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  function knock(direction, force = 5) {
    body.vx = direction * force;
    body.vy = -4.2;
    body.onGround = false;
  }

  return { body, spawn, update, reaches, nearCreature, overlaps, knock };
}
