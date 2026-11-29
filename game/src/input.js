// SKYFORGE input: mouse and keyboard, with the toolbar as part of the canvas.
// The renderer owns the toolbar's rectangles; this module asks it where they are.
import { ACTIONS, FIELD, TOOLBAR } from './config.js';

export function createInput(canvas, world, render, audio) {
  let tool = 'plank';
  let mouseX = 0;
  let mouseY = 0;
  let dragging = false;
  let dragStart = null;
  let grabbed = null;
  let grabOffsetX = 0;
  let grabOffsetY = 0;
  let hoverTool = null;

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function inToolbar(y) {
    return y >= FIELD.groundY + 4;
  }

  function toolAt(x, y) {
    const boxes = render.toolbarBoxes();
    for (const box of boxes) {
      if (x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) return box;
    }
    return null;
  }

  function selectTool(id) {
    tool = id;
    audio.blip(660, 0.05);
  }

  function runAction(id) {
    if (id === 'flip') {
      world.flipGravity();
      audio.whoosh();
    } else if (id === 'quake') {
      world.quake();
      audio.rumble();
    } else if (id === 'wind') {
      world.blowWind();
      audio.whoosh();
    } else if (id === 'clear') {
      world.clear();
      audio.blip(330, 0.08);
    }
  }

  function placeAt(x, y) {
    if (tool === 'crate') world.spawnCrate(x, y);
    else if (tool === 'ball') world.spawnBall(x, y);
    else if (tool === 'balloon') world.spawnBalloon(x, y);
    else if (tool === 'barrel') world.spawnBarrel(x, y);
    else if (tool === 'eraser') {
      const part = world.partAt(x, y);
      if (part) {
        world.removePart(part);
        audio.blip(220, 0.06);
      }
    }
    audio.blip(520, 0.04);
  }

  function onMouseDown(event) {
    audio.unlock();
    const pos = canvasPos(event);
    mouseX = pos.x;
    mouseY = pos.y;
    if (inToolbar(pos.y)) {
      const box = toolAt(pos.x, pos.y);
      if (box) {
        if (box.kind === 'tool') selectTool(box.id);
        else runAction(box.id);
      }
      return;
    }
    dragging = true;
    dragStart = { x: pos.x, y: pos.y };
    if (tool === 'grab') {
      let best = null;
      let bestDist = 46;
      for (const p of world.engine.particles) {
        const d = Math.hypot(p.x - pos.x, p.y - pos.y);
        if (d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
      if (best) {
        grabbed = best;
        grabOffsetX = best.x - pos.x;
        grabOffsetY = best.y - pos.y;
      }
    }
  }

  function onMouseMove(event) {
    const pos = canvasPos(event);
    mouseX = pos.x;
    mouseY = pos.y;
    if (inToolbar(pos.y)) {
      const box = toolAt(pos.x, pos.y);
      hoverTool = box ? box.id : null;
    } else {
      hoverTool = null;
    }
    if (grabbed) {
      grabbed.x = pos.x + grabOffsetX;
      grabbed.y = pos.y + grabOffsetY;
      grabbed.px = grabbed.x;
      grabbed.py = grabbed.y;
    }
  }

  function onMouseUp(event) {
    const pos = canvasPos(event);
    if (grabbed) {
      // A fling: hand the particle the mouse's last velocity.
      grabbed.px = grabbed.x - (pos.x - mouseX) * 2;
      grabbed.py = grabbed.y - (pos.y - mouseY) * 2;
      grabbed = null;
    }
    if (dragging && dragStart && !inToolbar(pos.y)) {
      if (tool === 'plank') world.spawnPlank(dragStart.x, dragStart.y, pos.x, pos.y, 'wood');
      else if (tool === 'beam') world.spawnPlank(dragStart.x, dragStart.y, pos.x, pos.y, 'steel');
      else if (tool === 'rope') world.spawnRope(dragStart.x, dragStart.y, pos.x, pos.y);
      else if (tool === 'crate' || tool === 'ball' || tool === 'balloon' || tool === 'barrel' || tool === 'eraser') {
        placeAt(pos.x, pos.y);
      }
      if (tool === 'plank' || tool === 'beam' || tool === 'rope') audio.blip(440, 0.05);
    }
    dragging = false;
    dragStart = null;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    const toolDef = TOOLBAR.find((t) => t.key === key);
    if (toolDef) {
      selectTool(toolDef.id);
      return;
    }
    const actionDef = ACTIONS.find((a) => a.key.toLowerCase() === key);
    if (actionDef) {
      runAction(actionDef.id);
      return;
    }
    if (key === 'p' || key === ' ') {
      world.state.paused = !world.state.paused;
      event.preventDefault();
    }
  }

  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('keydown', onKeyDown);

  return {
    get tool() {
      return tool;
    },
    set tool(id) {
      tool = id;
    },
    get mouse() {
      return { x: mouseX, y: mouseY };
    },
    get dragging() {
      return dragging;
    },
    get dragStart() {
      return dragStart;
    },
    get grabbed() {
      return grabbed;
    },
    get hoverTool() {
      return hoverTool;
    },
    selectTool,
    runAction,
  };
}
