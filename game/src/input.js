// input.js — keyboard + mouse untuk desktop.
// Mouse memilih alat/benih/bedeng dan mengklik tombol; keyboard 1-5 alat,
// Q/W/E/R pilih benih, B beli, J jual, Spasi akhiri hari, P jeda, M bisu.

export function makeInput(canvas) {
  const input = {
    mouseX: 640, mouseY: 360, mouseDown: false,
    clicked: null, // {x, y} sekali per klik, dikonsumsi dunia tiap frame
    keys: new Set(),
    pressed: new Set(), // tombol yang baru ditekan frame ini
  };

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = pos(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = pos(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.clicked = { x: p.x, y: p.y };
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.keys.add(e.code);
    input.pressed.add(e.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { input.keys.delete(e.code); });

  input.consumeClick = () => {
    const c = input.clicked;
    input.clicked = null;
    return c;
  };
  input.wasPressed = (code) => input.pressed.has(code);
  input.endFrame = () => { input.pressed.clear(); };
  return input;
}
