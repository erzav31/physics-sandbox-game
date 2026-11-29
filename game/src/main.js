// SKYFORGE entry point: wire the world, the renderer and the input together, run
// a fixed-step loop, and stage a screenshot scene when ?shot= is on the URL.
import { FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_PLAY } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, EVENT_BOOM, EVENT_BREAK, EVENT_RING, EVENT_STAR } from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const audio = createAudio();
const world = createWorld(createRandom(20261129));
const renderer = createRenderer(canvas);
const input = createInput(canvas, world, renderer, audio);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1);

function reportStatus() {
  const s = world.state;
  status.textContent =
    `SKYFORGE: score ${s.score}, parts ${world.parts.length}, ` +
    `particles ${world.engine.particles.length}, star ${s.starTouched ? 'touched' : 'untouched'}, ` +
    `hoops ${s.ringsHit.filter(Boolean).length}/3, max height ${(s.maxHeight / 10).toFixed(1)} m, ` +
    `gravity ${s.gravityDir === 1 ? 'down' : 'up'}.`;
}

function handleEvents(events) {
  if (events & EVENT_STAR) audio.chime();
  if (events & EVENT_RING) audio.blip(880, 0.12);
  if (events & EVENT_BOOM) audio.boom();
  else if (events & EVENT_BREAK) audio.crack();
}

if (shotName) {
  // Screenshot mode: stage the scene, draw exactly one frame, and stop.
  // No animation loop, so the capture is the same frame every time.
  const staged = stageShot(shotName, world, seed);
  renderer.render(world, input, staged.screen);
  reportStatus();
  document.title = `SKYFORGE — shot ${shotName}`;
} else {
  // A starter tower, so the first thing a player sees is something to play with.
  world.buildTower(560);
  world.scatterBalloons(3);
  world.say('Build with the toolbar — reach the STAR!', 4);
  let last = performance.now();
  let accumulator = 0;
  let statusTimer = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    let elapsed = (now - last) / 1000;
    last = now;
    if (elapsed > 0.1) elapsed = 0.1;
    accumulator += elapsed;
    let guard = 0;
    while (accumulator >= STEP && guard < 4) {
      if (!world.state.paused) handleEvents(world.step(STEP));
      accumulator -= STEP;
      guard += 1;
    }
    renderer.render(world, input, SCREEN_PLAY);
    statusTimer += elapsed;
    if (statusTimer > 0.5) {
      statusTimer = 0;
      reportStatus();
    }
  }
  requestAnimationFrame(frame);
}

window.addEventListener('error', (event) => {
  status.textContent = `SKYFORGE ERROR: ${event.message}`;
});

// Exposed for headless play-testing: state counts a test can read back.
window.__skyforge = { world, input };
