// input.js — keyboard and mouse, read by the game loop each frame.
// Keys answer in the same frame they are pressed: this module only records
// state, the game applies it on the very next update.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    left: false,
    right: false,
    up: false,
    down: false,
    burstPressed: false, // edge-triggered: true for exactly one frame
    restartPressed: false,
    pausePressed: false,
    mutePressed: false,
    startPressed: false,
    mouseX: 0,
    mouseY: 0,
    mouseActive: false, // true while the pointer steers the ship
    mouseDown: false,
    anyKey: false,
  };
  let lastMouseMove = 0;

  function keyName(e) {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') return 'left';
    if (k === 'arrowright' || k === 'd') return 'right';
    if (k === 'arrowup' || k === 'w') return 'up';
    if (k === 'arrowdown' || k === 's') return 'down';
    return null;
  }

  window.addEventListener('keydown', (e) => {
    const dir = keyName(e);
    if (dir) {
      state[dir] = true;
      keys.add(dir);
      e.preventDefault();
    }
    if (e.code === 'Space') {
      if (!e.repeat) state.burstPressed = true;
      e.preventDefault();
    }
    if (e.key === 'r' || e.key === 'R') {
      if (!e.repeat) state.restartPressed = true;
    }
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      if (!e.repeat) state.pausePressed = true;
    }
    if (e.key === 'm' || e.key === 'M') {
      if (!e.repeat) state.mutePressed = true;
    }
    if (e.key === 'Enter') {
      if (!e.repeat) state.startPressed = true;
    }
    state.anyKey = true;
  });

  window.addEventListener('keyup', (e) => {
    const dir = keyName(e);
    if (dir) {
      state[dir] = false;
      keys.delete(dir);
    }
  });

  function canvasPoint(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPoint(e);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseActive = true;
    lastMouseMove = performance.now();
  });

  canvas.addEventListener('mousedown', (e) => {
    const p = canvasPoint(e);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseActive = true;
    state.mouseDown = true;
    state.burstPressed = true;
    lastMouseMove = performance.now();
  });

  canvas.addEventListener('mouseup', () => {
    state.mouseDown = false;
  });

  canvas.addEventListener('mouseleave', () => {
    state.mouseDown = false;
  });

  // The pointer stops steering two seconds after it last moved, so the
  // keyboard always wins when the player puts the mouse down.
  function refresh(now) {
    if (now - lastMouseMove > 2000) state.mouseActive = false;
  }

  function consumeEdges() {
    state.burstPressed = false;
    state.restartPressed = false;
    state.pausePressed = false;
    state.mutePressed = false;
    state.startPressed = false;
  }

  return { state, refresh, consumeEdges };
}
