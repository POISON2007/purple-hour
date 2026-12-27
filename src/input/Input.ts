/** Touch (left stick, right-side drag, Run button) and keyboard + mouse. */
export function createInput(canvas: HTMLElement) {
  const stick = document.getElementById('stick')!, knob = document.getElementById('knob')!;
  const runBtn = document.getElementById('run')!;
  const keys = new Set<string>();
  let moveId: number | null = null, lookId: number | null = null;
  let ox = 0, oy = 0, sx = 0, sy = 0, lx = 0, ly = 0, dx = 0, dy = 0, runToggle = false;

  const reset = () => {
    moveId = lookId = null;
    sx = sy = dx = dy = 0;
    stick.hidden = true;
    keys.clear();
  };

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.45 && moveId === null) {
      moveId = e.pointerId;
      ox = e.clientX; oy = e.clientY;
      stick.style.left = `${ox}px`; stick.style.top = `${oy}px`;
      knob.style.transform = '';
      stick.hidden = false;
    } else if (lookId === null) {
      lookId = e.pointerId;
      lx = e.clientX; ly = e.clientY;
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId === moveId) {
      let x = e.clientX - ox, y = e.clientY - oy;
      const len = Math.hypot(x, y), max = 50;
      if (len > max) { x *= max / len; y *= max / len; }
      sx = x / max; sy = y / max;
      knob.style.transform = `translate(${x}px,${y}px)`;
    } else if (e.pointerId === lookId) {
      dx += e.clientX - lx; dy += e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
    }
  });
  const up = (e: PointerEvent) => {
    if (e.pointerId === moveId) { moveId = null; sx = sy = 0; stick.hidden = true; }
    if (e.pointerId === lookId) lookId = null;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  runBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    runToggle = !runToggle;
    runBtn.classList.toggle('on', runToggle);
  });
  addEventListener('keydown', (e) => keys.add(e.code));
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', reset);

  const key = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);
  return {
    reset,
    /** x = right, y = back; length never above 1. */
    move() {
      let x = sx + key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft');
      let y = sy + key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp');
      const len = Math.hypot(x, y);
      if (len > 1) { x /= len; y /= len; }
      return { x, y };
    },
    /** Look movement in pixels since the last call. */
    look() {
      const out = { dx, dy };
      dx = dy = 0;
      return out;
    },
    running: () => runToggle || key('ShiftLeft', 'ShiftRight') === 1,
  };
}
