// SKYFORGE physics: a small Verlet engine written for this game. Particles carry
// their previous position instead of a velocity, links hold them at a rest length,
// and the world steps in fixed slices so a scene replays exactly the same way.
import { CONSTRAINT_ITERATIONS, FIELD, GRAVITY, MAX_PARTICLES } from './config.js';

let nextParticleId = 1;

export function createParticle(x, y, radius, invMass) {
  return { id: nextParticleId++, x, y, px: x, py: y, radius, invMass, pinned: false, lift: 0, kind: 'part' };
}

export function createLink(a, b, rest, stiffness, breakAt, material) {
  return { a, b, rest, stiffness, breakAt, material, broken: false };
}

/**
 * The engine. `events` collects what happened this step (broken links, hard hits)
 * so the world can score, spark and sound them without the engine knowing why.
 */
export function createEngine() {
  const particles = [];
  const links = [];
  const events = { broken: [], hits: [] };

  function addParticle(particle) {
    if (particles.length >= MAX_PARTICLES) return null;
    particles.push(particle);
    return particle;
  }

  function addLink(link) {
    links.push(link);
    return link;
  }

  function removeParticles(dead) {
    for (const particle of dead) {
      const at = particles.indexOf(particle);
      if (at !== -1) particles.splice(at, 1);
    }
    for (let index = links.length - 1; index >= 0; index -= 1) {
      if (dead.includes(links[index].a) || dead.includes(links[index].b)) links.splice(index, 1);
    }
  }

  function removeLinks(dead) {
    for (let index = links.length - 1; index >= 0; index -= 1) {
      if (dead.includes(links[index])) links.splice(index, 1);
    }
  }

  /** One fixed step: integrate, satisfy links, then collide with the room and itself. */
  function step(dt, gravityDir, windX) {
    events.broken.length = 0;
    events.hits.length = 0;
    const dt2 = dt * dt;
    const damping = 0.995;
    for (const p of particles) {
      if (p.pinned) continue;
      const vx = (p.x - p.px) * damping;
      const vy = (p.y - p.py) * damping;
      p.px = p.x;
      p.py = p.y;
      p.x += vx + windX * p.invMass * dt2;
      // Gravity pulls every mass the same; balloons rise against it.
      // Only wind scales with inverse mass (a light part blows further).
      p.y += vy + (GRAVITY * gravityDir - p.lift) * dt2;
    }

    for (let pass = 0; pass < CONSTRAINT_ITERATIONS; pass += 1) {
      for (const link of links) {
        if (link.broken) continue;
        const dx = link.b.x - link.a.x;
        const dy = link.b.y - link.a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        if (dist > link.rest * link.breakAt) {
          link.broken = true;
          events.broken.push(link);
          continue;
        }
        const diff = ((dist - link.rest) / dist) * link.stiffness * 0.5;
        const wa = link.a.invMass;
        const wb = link.b.invMass;
        const sum = wa + wb;
        if (sum === 0) continue;
        const ox = dx * diff;
        const oy = dy * diff;
        if (!link.a.pinned) {
          link.a.x += (ox * wa) / sum;
          link.a.y += (oy * wa) / sum;
        }
        if (!link.b.pinned) {
          link.b.x -= (ox * wb) / sum;
          link.b.y -= (oy * wb) / sum;
        }
      }
    }
    for (let index = links.length - 1; index >= 0; index -= 1) {
      if (links[index].broken) links.splice(index, 1);
    }

    collideBounds(dt);
    collideParticles();
    return events;
  }

  function collideBounds() {
    const floor = FIELD.groundY;
    for (const p of particles) {
      if (p.pinned) continue;
      // Capture the velocity BEFORE clamping: the penetration depth would
      // otherwise eat it and every bounce would read as a dead stop.
      if (p.x < p.radius) {
        const vx = p.x - p.px;
        p.x = p.radius;
        p.px = p.x + vx * 0.4;
      } else if (p.x > FIELD.width - p.radius) {
        const vx = p.x - p.px;
        p.x = FIELD.width - p.radius;
        p.px = p.x + vx * 0.4;
      }
      if (p.y < FIELD.ceilingY + p.radius) {
        const vy = p.y - p.py;
        if (Math.abs(vy) > 9) events.hits.push({ x: p.x, y: p.y, speed: Math.abs(vy) });
        p.y = FIELD.ceilingY + p.radius;
        p.py = p.y + vy * 0.45;
      } else if (p.y > floor - p.radius) {
        const vy = p.y - p.py;
        if (Math.abs(vy) > 9) events.hits.push({ x: p.x, y: floor - p.radius, speed: Math.abs(vy) / 1 });
        p.y = floor - p.radius;
        p.py = p.y + vy * 0.45;
      }
    }
  }

  function collideParticles() {
    // Particles joined by a link are one joint, not two bodies: skip their
    // circle collision, or two parts born sharing a corner would blast apart.
    const linked = new Set();
    for (const link of links) {
      const a = link.a.id;
      const b = link.b.id;
      linked.add(a < b ? `${a}:${b}` : `${b}:${a}`);
    }
    for (let i = 0; i < particles.length; i += 1) {
      const a = particles[i];
      for (let j = i + 1; j < particles.length; j += 1) {
        const b = particles[j];
        if (a.pinned && b.pinned) continue;
        const key = a.id < b.id ? `${a.id}:${b.id}` : `${b.id}:${a.id}`;
        if (linked.has(key)) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.radius + b.radius;
        const distSq = dx * dx + dy * dy;
        if (distSq >= min * min || distSq === 0) continue;
        const dist = Math.sqrt(distSq);
        const push = ((min - dist) / dist) * 0.5;
        const wa = a.invMass;
        const wb = b.invMass;
        const sum = wa + wb;
        if (sum === 0) continue;
        const ox = dx * push;
        const oy = dy * push;
        if (!a.pinned) {
          a.x -= (ox * wa) / sum;
          a.y -= (oy * wa) / sum;
        }
        if (!b.pinned) {
          b.x += (ox * wb) / sum;
          b.y += (oy * wb) / sum;
        }
      }
    }
  }

  /** A radial blast: shove every particle away from (x, y) and snap close links. */
  function explode(x, y, radius, power) {
    const broken = [];
    for (const p of particles) {
      if (p.pinned) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > radius) continue;
      const force = (1 - dist / radius) * power;
      p.px -= (dx / dist) * force;
      p.py -= (dy / dist) * force;
    }
    for (const link of links) {
      const mx = (link.a.x + link.b.x) / 2;
      const my = (link.a.y + link.b.y) / 2;
      if (Math.hypot(mx - x, my - y) < radius * 0.7) {
        link.broken = true;
        broken.push(link);
      }
    }
    for (let index = links.length - 1; index >= 0; index -= 1) {
      if (links[index].broken) links.splice(index, 1);
    }
    return broken;
  }

  return { particles, links, events, addParticle, addLink, removeParticles, removeLinks, step, explode };
}
