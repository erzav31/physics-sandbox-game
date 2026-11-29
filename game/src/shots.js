// The screenshot scenes behind ?shot=start|play|end|flip. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a scripted
// build instead of a player, so the frame is what a short game really looks like
// and the same seed always gives the same frame.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { runFor } from './world.js';

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * `seed` keeps every scene deterministic.
 */
export function stageShot(name, world, seed) {
  const random = createRandom(seed || 1);
  world.reset();
  if (name === 'play') {
    // A tower mid-collapse: balls rain in, a quake hits, gravity flips.
    world.buildTower(430);
    world.buildTower(760);
    world.scatterBalls(8, 380, 900, 120);
    world.scatterBalloons(4);
    runFor(world, 1.2);
    world.quake();
    runFor(world, 1.4);
    world.flipGravity();
    runFor(world, 1.6);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    // The tower reaches the star: confetti and the STAR TOUCHED banner.
    world.buildSkyTower();
    world.scatterBalloons(3);
    runFor(world, 2.2);
    return { screen: SCREEN_END };
  }
  if (name === 'flip') {
    // Gravity already up: parts piled on the sky-ceiling, balls falling upward.
    world.buildTower(500);
    world.scatterBalls(6, 420, 860, 300);
    world.scatterBalloons(5);
    runFor(world, 1.0);
    world.flipGravity();
    world.blowWind();
    // Only 1.2 s after the flip: parts are still falling UP, mid-flight,
    // instead of already parked on the ceiling.
    runFor(world, 1.2);
    return { screen: SCREEN_PLAY };
  }
  // start: a fresh tower, a ball on a ramp bolted at both ends (a loose ramp
  // slides away under the ball), balloons rising — the title frame.
  world.buildTower(560);
  world.spawnPlank(180, 600, 400, 520, 'wood', { pinStart: true, pinEnd: true });
  world.spawnBall(210, 565);
  world.scatterBalloons(4);
  runFor(world, 2.5);
  return { screen: SCREEN_TITLE };
}
