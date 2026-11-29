// SKYFORGE world: the parts the player builds with, the tools that act on them,
// and the score. No drawing and no browser here, so the same world runs in the
// game, in the screenshot scenes and in a headless test.
import { FIELD, MATERIALS, MAX_PARTS, PART_DEFS, RING_POINTS, RINGS, STAR, STAR_FIRST_POINTS, STAR_REPEAT_POINTS, STEP } from './config.js';
import { createEngine, createLink, createParticle } from './physics.js';

export const EVENT_STAR = 1;
export const EVENT_RING = 2;
export const EVENT_BREAK = 4;
export const EVENT_BOOM = 8;

export function createWorld(random) {
  const engine = createEngine();
  const parts = [];
  let partId = 0;
  const state = {
    score: 0,
    starTouched: false,
    starHits: 0,
    ringsHit: [false, false, false],
    partsPlaced: 0,
    linksBroken: 0,
    explosions: 0,
    maxHeight: 0,
    gravityDir: 1,
    wind: 0,
    windTimer: 0,
    quakeTimer: 0,
    starCooldown: 0,
    elapsed: 0,
    paused: false,
    message: '',
    messageTimer: 0,
  };
  const sparks = [];
  const confetti = [];
  const floatingTexts = [];

  function say(text, seconds) {
    state.message = text;
    state.messageTimer = seconds || 2.2;
  }

  function addSpark(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const v = (0.4 + random() * 0.6) * speed;
      sparks.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - speed * 0.25, life: 0.5 + random() * 0.4, color });
    }
  }

  function addConfetti(x, y) {
    const colors = ['#ffd23f', '#ff5d8f', '#4ecdc4', '#ff8c42', '#a78bfa'];
    for (let i = 0; i < 70; i += 1) {
      confetti.push({
        x: x + (random() - 0.5) * 90,
        y: y + (random() - 0.5) * 30,
        vx: (random() - 0.5) * 260,
        vy: -80 - random() * 260,
        life: 1.4 + random(),
        color: colors[i % colors.length],
        size: 4 + random() * 5,
        spin: (random() - 0.5) * 12,
      });
    }
  }

  function addFloatText(x, y, text, color) {
    floatingTexts.push({ x, y, text, color: color || '#ffffff', life: 1.6 });
  }

  function registerPart(kind, particles, links) {
    if (parts.length >= MAX_PARTS) return null;
    const part = { id: partId + 1, kind, particles, links };
    partId += 1;
    parts.push(part);
    state.partsPlaced += 1;
    return part;
  }

  function particleAt(x, y) {
    for (const p of engine.particles) {
      if (Math.abs(p.x - x) < 2 && Math.abs(p.y - y) < 2) return p;
    }
    return null;
  }

  function spawnPlank(x1, y1, x2, y2, material, opts) {
    const def = PART_DEFS.plank;
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < def.minLength) return null;
    const mat = MATERIALS[material];
    const ux = (x2 - x1) / len;
    const uy = (y2 - y1) / len;
    // An end that lands on a part already there shares its particle: the
    // plank is nailed to the joint instead of being born on top of it and
    // shoving it apart on the first step.
    const existingA = particleAt(x1, y1);
    const existingB = particleAt(x2, y2);
    const a = existingA ?? engine.addParticle(createParticle(x1, y1, def.radius, 1));
    const b = existingB ?? engine.addParticle(createParticle(x2, y2, def.radius, 1));
    if (!a || !b) return null;
    // A bolted end never moves: the staged end scene bolts its crane arm in
    // place so the frame holds. Players never get a bolted part. A shared
    // particle is never bolted: it belongs to the part already there.
    if (opts && opts.pinStart && !existingA) a.pinned = true;
    if (opts && opts.pinEnd && !existingB) b.pinned = true;
    const link = engine.addLink(createLink(a, b, len, mat.stiffness, mat.breakAt, material));
    const part = registerPart(material === 'steel' ? 'beam' : 'plank', [a, b], [link]);
    if (!part) {
      // Undo only what this call made: a shared particle stays with its owner.
      engine.removeLinks([link]);
      if (!existingA) engine.removeParticles([a]);
      if (!existingB) engine.removeParticles([b]);
      return null;
    }
    if (!existingA) {
      a.kind = part.kind;
      a.ux = ux;
      a.uy = uy;
    }
    if (!existingB) {
      b.kind = part.kind;
      b.ux = ux;
      b.uy = uy;
    }
    return part;
  }

  function spawnCrate(x, y) {
    const size = PART_DEFS.crate.size;
    const half = size / 2;
    const corners = [
      [x - half, y - half],
      [x + half, y - half],
      [x + half, y + half],
      [x - half, y + half],
    ];
    const ps = [];
    const created = [];
    for (const [cx, cy] of corners) {
      // A corner that lands on a part already there shares its particle, the
      // way a plank's end does: two crates stacked corner to corner become one
      // joint instead of two circles born on top of each other and blasting
      // apart on the first step.
      const existing = particleAt(cx, cy);
      const p = existing ?? engine.addParticle(createParticle(cx, cy, PART_DEFS.crate.radius, 1));
      if (!p) {
        engine.removeParticles(created);
        return null;
      }
      if (!existing) created.push(p);
      p.kind = 'crate';
      ps.push(p);
    }
    const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
    const links = [];
    for (const [i, j] of edges) {
      const rest = Math.hypot(ps[j].x - ps[i].x, ps[j].y - ps[i].y);
      links.push(engine.addLink(createLink(ps[i], ps[j], rest, MATERIALS.wood.stiffness, MATERIALS.wood.breakAt, 'wood')));
    }
    const part = registerPart('crate', ps, links);
    if (!part) {
      engine.removeLinks(links);
      engine.removeParticles(created);
    }
    return part;
  }

  function spawnBall(x, y) {
    const p = engine.addParticle(createParticle(x, y, PART_DEFS.ball.radius, 0.6));
    if (!p) return null;
    p.kind = 'ball';
    const part = registerPart('ball', [p], []);
    if (!part) engine.removeParticles([p]);
    return part;
  }

  function spawnBalloon(x, y) {
    const p = engine.addParticle(createParticle(x, y, PART_DEFS.balloon.radius, 0.8));
    if (!p) return null;
    p.kind = 'balloon';
    p.lift = PART_DEFS.balloon.lift;
    const part = registerPart('balloon', [p], []);
    if (!part) engine.removeParticles([p]);
    return part;
  }

  function spawnBarrel(x, y) {
    const p = engine.addParticle(createParticle(x, y, PART_DEFS.barrel.radius, 0.8));
    if (!p) return null;
    p.kind = 'barrel';
    const part = registerPart('barrel', [p], []);
    if (!part) engine.removeParticles([p]);
    return part;
  }

  function spawnRope(x1, y1, x2, y2) {
    const segs = PART_DEFS.rope.segments;
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 40) return null;
    const ps = [];
    for (let i = 0; i <= segs; i += 1) {
      const t = i / segs;
      const p = engine.addParticle(createParticle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, PART_DEFS.rope.radius, 1));
      if (!p) return null;
      p.kind = 'rope';
      ps.push(p);
    }
    const links = [];
    for (let i = 0; i < segs; i += 1) {
      links.push(engine.addLink(createLink(ps[i], ps[i + 1], len / segs, MATERIALS.rope.stiffness, MATERIALS.rope.breakAt, 'rope')));
    }
    const part = registerPart('rope', ps, links);
    if (!part) engine.removeParticles(ps);
    return part;
  }

  function spawn(kind, x1, y1, x2, y2) {
    if (kind === 'plank') return spawnPlank(x1, y1, x2, y2, 'wood');
    if (kind === 'beam') return spawnPlank(x1, y1, x2, y2, 'steel');
    if (kind === 'rope') return spawnRope(x1, y1, x2, y2);
    if (kind === 'crate') return spawnCrate(x1, y1);
    if (kind === 'ball') return spawnBall(x1, y1);
    if (kind === 'balloon') return spawnBalloon(x1, y1);
    if (kind === 'barrel') return spawnBarrel(x1, y1);
    return null;
  }

  function removePart(part) {
    const at = parts.indexOf(part);
    if (at === -1) return;
    parts.splice(at, 1);
    engine.removeParticles(part.particles);
    // A plank nailed to the erased part shares its particles: drop any other
    // part that has no live particle left instead of drawing a ghost of it.
    for (let i = parts.length - 1; i >= 0; i -= 1) {
      if (!parts[i].particles.some((p) => engine.particles.includes(p))) parts.splice(i, 1);
    }
  }

  function partAt(x, y) {
    let best = null;
    let bestDist = 30;
    for (const part of parts) {
      for (const p of part.particles) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestDist + p.radius) {
          bestDist = d;
          best = part;
        }
      }
    }
    return best;
  }

  function explodeAt(x, y) {
    const broken = engine.explode(x, y, 230, 26);
    state.linksBroken += broken.length;
    state.explosions += 1;
    addSpark(x, y, '#ff8c42', 26, 320);
    addSpark(x, y, '#ffd23f', 18, 220);
    return EVENT_BOOM;
  }

  function flipGravity() {
    state.gravityDir *= -1;
    say(state.gravityDir === 1 ? 'GRAVITY DOWN — the floor is home again' : 'GRAVITY UP — everything falls to the sky!', 2.4);
    return state.gravityDir;
  }

  function quake() {
    state.quakeTimer = 0.6;
    say('QUAKE! Hold your tower together!', 2);
  }

  function blowWind() {
    state.windTimer = 3;
    state.wind = random() < 0.5 ? -1 : 1;
    say(state.wind === 1 ? 'WIND → pushing everything right' : 'WIND ← pushing everything left', 2.4);
  }

  function clear() {
    for (const part of [...parts]) removePart(part);
    state.score = 0;
    state.starTouched = false;
    state.starHits = 0;
    state.ringsHit = [false, false, false];
    state.partsPlaced = 0;
    state.linksBroken = 0;
    state.explosions = 0;
    state.maxHeight = 0;
    state.gravityDir = 1;
    state.wind = 0;
    state.windTimer = 0;
    state.starCooldown = 0;
    sparks.length = 0;
    confetti.length = 0;
    floatingTexts.length = 0;
    say('Cleared. Build something new.', 2);
  }

  function reset() {
    clear();
    state.elapsed = 0;
  }

  /** One fixed step. Returns event flags for what the player should hear and see. */
  function step(dt) {
    let events = 0;
    state.elapsed += dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (state.windTimer > 0) {
      state.windTimer -= dt;
      if (state.windTimer <= 0) state.wind = 0;
    }
    let windX = state.wind * 420;
    if (state.quakeTimer > 0) {
      state.quakeTimer -= dt;
      // A quake shakes every particle's POSITION differently, so the links
      // between them stretch past their snap point in the same step — a
      // uniform shove would just slide the tower along unharmed.
      for (const p of engine.particles) {
        if (!p.pinned) p.x += (random() - 0.5) * 10;
      }
    }
    const ev = engine.step(dt, state.gravityDir, windX);
    for (const link of ev.broken) {
      state.linksBroken += 1;
      const mx = (link.a.x + link.b.x) / 2;
      const my = (link.a.y + link.b.y) / 2;
      addSpark(mx, my, '#e8b06a', 6, 160);
      events |= EVENT_BREAK;
    }
    for (const hit of ev.hits) {
      if (hit.speed > 14) addSpark(hit.x, hit.y, '#cfd8e3', 3, 120);
    }
    // Barrels blow up on a hard landing: the bounce has already happened by the
    // time we look, so the threshold is on the post-bounce speed (about 45% of
    // the impact). A drop of ~300 px or more is enough; a gentle put-down is not.
    for (const part of [...parts]) {
      if (part.kind !== 'barrel') continue;
      const p = part.particles[0];
      const speed = Math.hypot(p.x - p.px, p.y - p.py) / dt;
      const onFloor = p.y > FIELD.groundY - p.radius - 1 || p.y < FIELD.ceilingY + p.radius + 1;
      if (onFloor && speed > 300) {
        events |= explodeAt(p.x, p.y);
        removePart(part);
      }
    }
    // The star pays once per touch, then rests for 2 seconds: a part parked
    // in the ring must not farm +50 every single step.
    if (state.starCooldown > 0) state.starCooldown -= dt;
    for (const p of engine.particles) {
      if (Math.hypot(p.x - STAR.x, p.y - STAR.y) < STAR.radius + p.radius) {
        if (state.starCooldown <= 0) {
          state.starCooldown = 2;
          state.starHits += 1;
          const points = state.starTouched ? STAR_REPEAT_POINTS : STAR_FIRST_POINTS;
          state.score += points;
          state.starTouched = true;
          addConfetti(STAR.x, STAR.y);
          addFloatText(STAR.x, STAR.y + 70, `STAR +${points}`, '#ffd23f');
          events |= EVENT_STAR;
        }
        break;
      }
    }
    // A ball through a hoop scores once per hoop until the board is cleared.
    for (let i = 0; i < RINGS.length; i += 1) {
      if (state.ringsHit[i]) continue;
      const ring = RINGS[i];
      for (const part of parts) {
        if (part.kind !== 'ball') continue;
        const p = part.particles[0];
        if (Math.hypot(p.x - ring.x, p.y - ring.y) < ring.radius - 6) {
          state.ringsHit[i] = true;
          state.score += RING_POINTS;
          addSpark(ring.x, ring.y, '#4ecdc4', 16, 200);
          addFloatText(ring.x, ring.y - 56, `HOOP +${RING_POINTS}`, '#4ecdc4');
          events |= EVENT_RING;
        }
      }
    }
    // Highest any part has climbed, in metres of playfield (10 px = 1 m).
    for (const p of engine.particles) {
      const height = Math.max(0, FIELD.groundY - p.y);
      if (height > state.maxHeight) state.maxHeight = height;
    }
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const s = sparks[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 500 * dt;
      if (s.life <= 0) sparks.splice(i, 1);
    }
    for (let i = confetti.length - 1; i >= 0; i -= 1) {
      const c = confetti[i];
      c.life -= dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 620 * dt;
      c.vx *= 0.99;
      if (c.life <= 0 || c.y > FIELD.groundY) confetti.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i -= 1) {
      const t = floatingTexts[i];
      t.life -= dt;
      t.y -= 34 * dt;
      if (t.life <= 0) floatingTexts.splice(i, 1);
    }
    return events;
  }

  // ---- scripted demo builds, for the screenshot scenes (and the "Demo" key) ----
  function buildTower(baseX) {
    // A wooden tower: three crate storeys, each capped by a plank that runs
    // corner to corner. Corners that meet share one particle (see spawnCrate),
    // so the tower is one jointed frame, not loose boxes.
    const crates = [];
    for (let row = 0; row < 3; row += 1) {
      // Bottom row centres at groundY - 30, so its feet rest exactly on the
      // floor (709) instead of spawning sunk 7 px into it and kicking apart.
      const y = FIELD.groundY - 30 - row * 46;
      crates.push(spawnCrate(baseX, y));
      crates.push(spawnCrate(baseX + 46, y));
      spawnPlank(baseX - 23, y - 23, baseX + 69, y - 23, 'wood');
    }
    return crates;
  }

  function buildSkyTower() {
    // Three storeys only: a four-storey shared-corner frame shears and
    // pancakes under its own weight in this engine, a three-storey one stands.
    // A steel crane arm, bolted at the star, rises from its top to the star.
    let y = FIELD.groundY - 30;
    for (let row = 0; row < 3; row += 1) {
      spawnCrate(560, y);
      spawnCrate(606, y);
      spawnPlank(537, y - 23, 629, y - 23, 'wood');
      y -= 46;
    }
    // The crane arm is bolted at BOTH ends to thin air, clear of the tower's
    // corners: tethering it to the tower's top corner yanked the top row and
    // buckled the middle. It is a set piece for this scene, not a part.
    spawnPlank(600, 560, 628, 118, 'steel', { pinStart: true, pinEnd: true });
    spawnBall(700, 690);
  }

  function scatterBalls(count, x0, x1, y) {
    for (let i = 0; i < count; i += 1) {
      spawnBall(x0 + random() * (x1 - x0), y - random() * 120);
    }
  }

  function scatterBalloons(count) {
    // Balloons rise straight up, so they spawn at the edges: one rising through
    // a tower would shove its crates apart on the way to the ceiling.
    for (let i = 0; i < count; i += 1) {
      const left = random() < 0.5;
      const x = left ? 100 + random() * 320 : 860 + random() * 320;
      spawnBalloon(x, FIELD.groundY - 60 - random() * 260);
    }
  }

  return {
    engine, parts, state, sparks, confetti, floatingTexts,
    spawn, spawnPlank, spawnCrate, spawnBall, spawnBalloon, spawnBarrel, spawnRope,
    removePart, partAt, explodeAt, flipGravity, quake, blowWind, clear, reset, step,
    buildTower, buildSkyTower, scatterBalls, scatterBalloons, say,
  };
}

// Fixed-step helper used by the screenshot scenes: run the world forward N seconds.
export function runFor(world, seconds) {
  for (let i = 0; i < Math.round(seconds / STEP); i += 1) world.step(STEP);
}
