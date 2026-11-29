// SKYFORGE tuning: every number the physics sandbox plays by. One place, so a
// balance change never means hunting through the engine, the world or the renderer.
export const FIELD = {
  width: 1280,
  height: 800,
  toolbarHeight: 84,
  groundY: 716,
  ceilingY: 0,
};

export const STEP = 1 / 60;
export const GRAVITY = 900;
export const WIND_FORCE = 420;
export const MAX_PARTICLES = 380;
export const MAX_PARTS = 120;
export const CONSTRAINT_ITERATIONS = 4;

// The star ring the player builds toward: touch it and the run pays out.
export const STAR = { x: 640, y: 92, radius: 46 };
export const STAR_FIRST_POINTS = 500;
export const STAR_REPEAT_POINTS = 50;

// Three target hoops floating in the air: a ball through the middle scores.
export const RINGS = [
  { x: 210, y: 300, radius: 42 },
  { x: 1070, y: 300, radius: 42 },
  { x: 640, y: 430, radius: 42 },
];
export const RING_POINTS = 100;

// Plank and beam lengths, in pixels, and how far a link may stretch before it snaps.
export const MATERIALS = {
  wood: { breakAt: 1.25, stiffness: 0.9, color: '#b07a3f', edge: '#7d5426' },
  steel: { breakAt: 1.9, stiffness: 1, color: '#8fa3b5', edge: '#5d7080' },
  rope: { breakAt: 2.2, stiffness: 0.85, color: '#d8c08a', edge: '#a68f56' },
};

export const PART_DEFS = {
  plank: { minLength: 50, maxLength: 260, radius: 7 },
  beam: { minLength: 50, maxLength: 260, radius: 8 },
  crate: { size: 46, radius: 7 },
  ball: { radius: 14 },
  balloon: { radius: 16, lift: 1500 },
  barrel: { radius: 15 },
  rope: { segments: 5, radius: 4 },
};

export const TOOLBAR = [
  { id: 'plank', label: 'Plank', key: '1', hint: 'drag' },
  { id: 'beam', label: 'Steel beam', key: '2', hint: 'drag' },
  { id: 'crate', label: 'Crate', key: '3', hint: 'click' },
  { id: 'ball', label: 'Ball', key: '4', hint: 'click' },
  { id: 'balloon', label: 'Balloon', key: '5', hint: 'click' },
  { id: 'rope', label: 'Rope', key: '6', hint: 'drag' },
  { id: 'barrel', label: 'Powder keg', key: '7', hint: 'click' },
  { id: 'grab', label: 'Grab', key: '8', hint: 'drag' },
  { id: 'eraser', label: 'Eraser', key: '9', hint: 'click' },
];

export const ACTIONS = [
  { id: 'flip', label: 'FLIP GRAVITY', key: 'G' },
  { id: 'quake', label: 'QUAKE', key: 'Q' },
  { id: 'wind', label: 'WIND', key: 'W' },
  { id: 'clear', label: 'CLEAR', key: 'C' },
];
