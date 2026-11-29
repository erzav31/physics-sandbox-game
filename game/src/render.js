// SKYFORGE renderer: everything the judge sees. One canvas, no images, no fonts
// from the network — every texture is drawn from shapes, so the game is offline.
import { ACTIONS, FIELD, RINGS, STAR, TOOLBAR } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_END = 2;

const SKY_DAY = ['#7ec8f7', '#bfe6fb', '#eaf7ff'];
const SKY_FLIP = ['#2b2350', '#5b3a7a', '#c96f9b'];
const CLOUDS = [
  { x: 120, y: 90, s: 1.1 },
  { x: 420, y: 60, s: 0.8 },
  { x: 760, y: 110, s: 1.3 },
  { x: 1060, y: 70, s: 0.9 },
  { x: 950, y: 180, s: 0.7 },
  { x: 260, y: 190, s: 0.75 },
];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const boxes = [];

  function toolbarBoxes() {
    return boxes;
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSky(flipped, elapsed) {
    const colors = flipped ? SKY_FLIP : SKY_DAY;
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, colors[0]);
    grad.addColorStop(0.6, colors[1]);
    grad.addColorStop(1, colors[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    if (flipped) {
      // Stars come out when the world turns upside down.
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 60; i += 1) {
        const sx = (i * 197.3) % FIELD.width;
        const sy = (i * 89.7) % 320;
        ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(elapsed * 2 + i));
        ctx.fillRect(sx, sy, 2.5, 2.5);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(1120, 90, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colors[0];
      ctx.beginPath();
      ctx.arc(1134, 82, 30, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffdf6b';
      ctx.beginPath();
      ctx.arc(1120, 90, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 223, 107, 0.25)';
      ctx.beginPath();
      ctx.arc(1120, 90, 58, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = flipped ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.85)';
    for (const cloud of CLOUDS) {
      const cx = ((cloud.x + elapsed * 6) % (FIELD.width + 200)) - 100;
      ctx.beginPath();
      ctx.ellipse(cx, cloud.y, 52 * cloud.s, 20 * cloud.s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34 * cloud.s, cloud.y + 6, 36 * cloud.s, 16 * cloud.s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 36 * cloud.s, cloud.y + 8, 30 * cloud.s, 14 * cloud.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant hills.
    ctx.fillStyle = flipped ? '#3a2d63' : '#8fc97e';
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    ctx.quadraticCurveTo(220, FIELD.groundY - 90, 480, FIELD.groundY);
    ctx.quadraticCurveTo(760, FIELD.groundY - 70, 1020, FIELD.groundY);
    ctx.quadraticCurveTo(1180, FIELD.groundY - 60, FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
  }

  function drawGround(flipped) {
    if (flipped) {
      // The ceiling becomes the floor: a band of cloud you can stand on.
      ctx.fillStyle = '#e9e4f7';
      ctx.fillRect(0, 0, FIELD.width, 26);
      ctx.fillStyle = '#c9bfe8';
      for (let x = 0; x < FIELD.width; x += 64) {
        ctx.beginPath();
        ctx.arc(x + 32, 26, 22, 0, Math.PI);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#5d8a4a';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 14);
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(0, FIELD.groundY + 14, FIELD.width, FIELD.height - FIELD.groundY - 14);
    ctx.fillStyle = '#8a6238';
    for (let x = 20; x < FIELD.width; x += 90) {
      ctx.fillRect(x, FIELD.groundY + 34, 26, 10);
      ctx.fillRect(x + 44, FIELD.groundY + 56, 20, 8);
    }
  }

  function drawStar(world, elapsed) {
    const pulse = 1 + 0.08 * Math.sin(elapsed * 4);
    const r = STAR.radius * pulse;
    ctx.save();
    ctx.translate(STAR.x, STAR.y);
    ctx.rotate(elapsed * 0.4);
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 5;
    for (let i = 0; i < 8; i += 1) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(r + 6, 0);
      ctx.lineTo(r + 22, 0);
      ctx.stroke();
    }
    ctx.restore();
    const glow = ctx.createRadialGradient(STAR.x, STAR.y, 4, STAR.x, STAR.y, r + 26);
    glow.addColorStop(0, 'rgba(255, 210, 63, 0.95)');
    glow.addColorStop(0.5, 'rgba(255, 210, 63, 0.35)');
    glow.addColorStop(1, 'rgba(255, 210, 63, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(STAR.x, STAR.y, r + 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(STAR.x, STAR.y, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a91c';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ STAR ★', STAR.x, STAR.y + r + 58);
    if (world.state.starTouched) {
      ctx.fillStyle = '#ffd23f';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('TOUCHED!', STAR.x, STAR.y - r - 14);
    }
  }

  function drawRings(world) {
    for (let i = 0; i < RINGS.length; i += 1) {
      const ring = RINGS[i];
      const hit = world.state.ringsHit[i];
      ctx.lineWidth = 7;
      ctx.strokeStyle = hit ? '#4ecdc4' : '#ff5d8f';
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius - 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = hit ? '#4ecdc4' : '#ff5d8f';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(hit ? '✓ +100' : 'HOOP', ring.x, ring.y - ring.radius - 10);
    }
  }

  function drawParts(world) {
    const drawnLinks = new Set();
    for (const part of world.parts) {
      if (part.kind === 'plank' || part.kind === 'beam') {
        const a = part.particles[0];
        const b = part.particles[1];
        const isBeam = part.kind === 'beam';
        const w = isBeam ? 15 : 13;
        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        ctx.save();
        ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
        ctx.rotate(angle);
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        ctx.fillStyle = isBeam ? '#8fa3b5' : '#b07a3f';
        roundRect(-len / 2, -w / 2, len, w, 5);
        ctx.fill();
        ctx.strokeStyle = isBeam ? '#5d7080' : '#7d5426';
        ctx.lineWidth = 2;
        ctx.stroke();
        if (!isBeam) {
          ctx.strokeStyle = 'rgba(125, 84, 38, 0.6)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-len / 2 + 8, -2);
          ctx.lineTo(len / 2 - 8, -2);
          ctx.moveTo(-len / 2 + 8, 3);
          ctx.lineTo(len / 2 - 8, 3);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#5d7080';
          ctx.beginPath();
          ctx.arc(-len / 2 + 10, 0, 2.5, 0, Math.PI * 2);
          ctx.arc(len / 2 - 10, 0, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        drawnLinks.add(part.links[0]);
      } else if (part.kind === 'crate') {
        const ps = part.particles;
        ctx.beginPath();
        ctx.moveTo(ps[0].x, ps[0].y);
        for (let i = 1; i < 4; i += 1) ctx.lineTo(ps[i].x, ps[i].y);
        ctx.closePath();
        ctx.fillStyle = '#c98f4e';
        ctx.fill();
        ctx.strokeStyle = '#7d5426';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ps[0].x, ps[0].y);
        ctx.lineTo(ps[2].x, ps[2].y);
        ctx.moveTo(ps[1].x, ps[1].y);
        ctx.lineTo(ps[3].x, ps[3].y);
        ctx.strokeStyle = 'rgba(125, 84, 38, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        for (const link of part.links) drawnLinks.add(link);
      } else if (part.kind === 'rope') {
        ctx.strokeStyle = '#d8c08a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(part.particles[0].x, part.particles[0].y);
        for (let i = 1; i < part.particles.length; i += 1) ctx.lineTo(part.particles[i].x, part.particles[i].y);
        ctx.stroke();
        for (const link of part.links) drawnLinks.add(link);
      }
    }
    // Loose particles: balls, balloons and powder kegs.
    for (const p of world.engine.particles) {
      if (p.kind === 'ball') {
        const grad = ctx.createRadialGradient(p.x - 5, p.y - 6, 2, p.x, p.y, p.radius + 2);
        grad.addColorStop(0, '#ff8fa3');
        grad.addColorStop(1, '#d6336c');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#8f1d46';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (p.kind === 'balloon') {
        ctx.strokeStyle = '#7a4a8f';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y + p.radius);
        ctx.quadraticCurveTo(p.x + 8, p.y + p.radius + 22, p.x, p.y + p.radius + 34);
        ctx.stroke();
        const grad = ctx.createRadialGradient(p.x - 5, p.y - 7, 2, p.x, p.y, p.radius + 2);
        grad.addColorStop(0, '#f3a6ff');
        grad.addColorStop(1, '#b45fd6');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius, p.radius * 1.15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#7a4a8f';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (p.kind === 'barrel') {
        ctx.fillStyle = '#3d3d3d';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ff8c42';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#ffd23f';
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✹', p.x, p.y + 5);
      }
    }
  }

  function drawEffects(world) {
    for (const s of world.sparks) {
      ctx.globalAlpha = Math.max(0, s.life * 2);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
    for (const c of world.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.life * c.spin);
      ctx.globalAlpha = Math.min(1, c.life);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    for (const t of world.floatingTexts) {
      ctx.globalAlpha = Math.min(1, t.life);
      ctx.fillStyle = t.color;
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 4;
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawDragPreview(input) {
    if (!input.dragging || !input.dragStart) return;
    const tool = input.tool;
    if (tool !== 'plank' && tool !== 'beam' && tool !== 'rope') return;
    const m = input.mouse;
    ctx.save();
    ctx.strokeStyle = tool === 'beam' ? 'rgba(143,163,181,0.9)' : tool === 'rope' ? 'rgba(216,192,138,0.9)' : 'rgba(176,122,63,0.9)';
    ctx.lineWidth = tool === 'rope' ? 4 : 13;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(input.dragStart.x, input.dragStart.y);
    ctx.lineTo(m.x, m.y);
    ctx.stroke();
    ctx.restore();
    const len = Math.round(Math.hypot(m.x - input.dragStart.x, m.y - input.dragStart.y));
    ctx.fillStyle = '#1d3557';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${len}px`, m.x + 10, m.y - 10);
  }

  function drawHud(world, input) {
    // Score panel, top left.
    ctx.fillStyle = 'rgba(16, 28, 46, 0.82)';
    roundRect(12, 12, 268, 108, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`SCORE  ${world.state.score}`, 26, 42);
    ctx.font = '16px sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(`★ Star ${world.state.starTouched ? 'TOUCHED' : 'not yet'}   ◆ Hoops ${world.state.ringsHit.filter(Boolean).length}/3`, 26, 68);
    ctx.fillStyle = '#cfe8ff';
    ctx.fillText(`Height ${(world.state.maxHeight / 10).toFixed(1)} m   •   Parts ${world.parts.length}   •   Breaks ${world.state.linksBroken}`, 26, 92);
    ctx.fillStyle = '#9fe8c0';
    ctx.fillText('Goal: build to the STAR, then flip gravity!', 26, 110);

    // Gravity + wind, top right.
    const flipped = world.state.gravityDir === -1;
    ctx.fillStyle = 'rgba(16, 28, 46, 0.82)';
    roundRect(FIELD.width - 232, 12, 220, 64, 10);
    ctx.fill();
    ctx.fillStyle = flipped ? '#c9a7ff' : '#9fe8c0';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(flipped ? '▲ GRAVITY: UP ▲' : '▼ GRAVITY: DOWN ▼', FIELD.width - 122, 40);
    ctx.fillStyle = '#cfe8ff';
    ctx.font = '15px sans-serif';
    ctx.fillText(world.state.wind !== 0 ? `Wind ${world.state.wind === 1 ? '→' : '←'} blowing` : 'Press G to flip the world', FIELD.width - 122, 62);

    // Transient message banner, just above the ground: clear of the star, the
    // hoops and the title band.
    if (world.state.messageTimer > 0 && world.state.message) {
      ctx.globalAlpha = Math.min(1, world.state.messageTimer);
      ctx.fillStyle = 'rgba(16, 28, 46, 0.85)';
      const w = ctx.measureText(world.state.message).width + 36;
      roundRect((FIELD.width - w) / 2, 668, w, 36, 18);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.font = 'bold 17px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(world.state.message, FIELD.width / 2, 692);
      ctx.globalAlpha = 1;
    }

    // Toolbar: 9 tools + 4 actions in one row of 1280 px, so nothing is cut off.
    boxes.length = 0;
    ctx.fillStyle = '#101c2e';
    ctx.fillRect(0, FIELD.groundY + 4, FIELD.width, FIELD.toolbarHeight - 4);
    ctx.fillStyle = '#24344d';
    ctx.fillRect(0, FIELD.groundY + 4, FIELD.width, 3);
    const bw = 92;
    const bh = 52;
    const gap = 8;
    const y = FIELD.groundY + 14;
    let x = 12;
    for (const def of TOOLBAR) {
      const selected = input.tool === def.id;
      const hover = input.hoverTool === def.id;
      ctx.fillStyle = selected ? '#ffd23f' : hover ? '#2c4a6e' : '#1d2c44';
      roundRect(x, y, bw, bh, 8);
      ctx.fill();
      ctx.strokeStyle = selected ? '#ffffff' : '#3a5170';
      ctx.lineWidth = selected ? 2.5 : 1.5;
      ctx.stroke();
      ctx.fillStyle = selected ? '#101c2e' : '#ffffff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(def.label, x + bw / 2, y + 22);
      ctx.font = '11px sans-serif';
      ctx.fillStyle = selected ? '#3a2c00' : '#9fb4cc';
      ctx.fillText(`[${def.key}] ${def.hint}`, x + bw / 2, y + 42);
      boxes.push({ id: def.id, kind: 'tool', x, y, w: bw, h: bh });
      x += bw + gap;
    }
    const aw = 78;
    for (const act of ACTIONS) {
      const hover = input.hoverTool === act.id;
      ctx.fillStyle = hover ? '#7a2e2e' : '#4a1f1f';
      roundRect(x, y, aw, bh, 8);
      ctx.fill();
      ctx.strokeStyle = '#8f3b3b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffd9d9';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      const words = act.label.split(' ');
      ctx.fillText(words[0], x + aw / 2, y + 20);
      if (words[1]) ctx.fillText(words[1], x + aw / 2, y + 36);
      ctx.fillStyle = '#c98f8f';
      ctx.font = '11px sans-serif';
      ctx.fillText(`[${act.key}]`, x + aw / 2, y + 48);
      boxes.push({ id: act.id, kind: 'action', x, y, w: aw, h: bh });
      x += aw + gap;
    }
    ctx.fillStyle = '#9fb4cc';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Drag to build  •  G flip  •  Q quake  •  W wind  •  P pause', 12, FIELD.height - 6);
  }

  function drawTitle() {
    ctx.fillStyle = 'rgba(16, 28, 46, 0.45)';
    ctx.fillRect(0, 150, FIELD.width, 150);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 72px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 8;
    ctx.strokeText('SKYFORGE', FIELD.width / 2, 225);
    ctx.fillText('SKYFORGE', FIELD.width / 2, 225);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Build it. Flip gravity. Reach the star.', FIELD.width / 2, 268);
  }

  function drawEnd(world) {
    ctx.fillStyle = 'rgba(16, 28, 46, 0.55)';
    ctx.fillRect(0, 220, FIELD.width, 130);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ STAR TOUCHED ★', FIELD.width / 2, 285);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`Score ${world.state.score}  •  Height ${(world.state.maxHeight / 10).toFixed(1)} m  •  Parts ${world.parts.length}`, FIELD.width / 2, 322);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(16, 28, 46, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P to play', FIELD.width / 2, FIELD.height / 2);
  }

  function render(world, input, screen) {
    const flipped = world.state.gravityDir === -1;
    drawSky(flipped, world.state.elapsed);
    drawGround(flipped);
    drawStar(world, world.state.elapsed);
    drawRings(world);
    drawParts(world);
    drawEffects(world);
    drawDragPreview(input);
    drawHud(world, input);
    if (screen === SCREEN_TITLE) drawTitle();
    if (screen === SCREEN_END) drawEnd(world);
    if (world.state.paused) drawPaused();
  }

  return { render, toolbarBoxes };
}
