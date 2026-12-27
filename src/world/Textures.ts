import * as THREE from 'three';

/** Procedural surfaces (stand-ins until photo textures are added). */
type Painter = (g: CanvasRenderingContext2D, h: CanvasRenderingContext2D, size: number, rnd: () => number) => void;

function seeded(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

function surface(paint: Painter, seed: number, strength: number, params: THREE.MeshStandardMaterialParameters) {
  const size = 256;
  const make = () => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    return c.getContext('2d', { willReadFrequently: true })!;
  };
  const color = make(), height = make();
  paint(color, height, size, seeded(seed));

  // Normal map from the height canvas, wrapping at the edges so tiles join.
  const src = height.getImageData(0, 0, size, size).data;
  const out = make(), img = out.createImageData(size, size);
  const at = (x: number, y: number) => src[(((y + size) % size) * size + ((x + size) % size)) * 4] / 255;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(nx, ny, 1), i = (y * size + x) * 4;
      img.data.set([(nx / len) * 127 + 128, (ny / len) * 127 + 128, (1 / len) * 127 + 128, 255], i);
    }
  }
  out.putImageData(img, 0, 0);

  const tex = (g: CanvasRenderingContext2D, srgb: boolean) => {
    const t = new THREE.CanvasTexture(g.canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return new THREE.MeshStandardMaterial({ map: tex(color, true), normalMap: tex(out, false), ...params });
}

/** Staggered blocks with mortar lines: cobbles, bricks and planks. */
function blocks(rows: number, cols: number, hue: number, sat: number, light: number, gap: number): Painter {
  return (g, h, size, rnd) => {
    g.fillStyle = `hsl(${hue},${sat}%,${light * 0.45}%)`;
    g.fillRect(0, 0, size, size);
    h.fillStyle = '#000';
    h.fillRect(0, 0, size, size);
    const bw = size / cols, bh = size / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw / 2) + rnd() * 6;
      for (let c = -1; c <= cols; c++) {
        const x = c * bw + offset, y = r * bh;
        const shade = light + (rnd() - 0.5) * 9, v = 170 + rnd() * 60;
        // Draw again one tile to the left and right so the texture repeats cleanly.
        for (const dx of [-size, 0, size]) {
          g.fillStyle = `hsl(${hue},${sat}%,${shade}%)`;
          g.fillRect(x + dx + gap, y + gap, bw - gap * 2, bh - gap * 2);
          h.fillStyle = `rgb(${v},${v},${v})`;
          h.fillRect(x + dx + gap, y + gap, bw - gap * 2, bh - gap * 2);
        }
      }
    }
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * size, y = rnd() * size, s = 1 + rnd() * 2;
      g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},0.07)`;
      g.fillRect(x, y, s, s);
    }
  };
}

export function createMaterials() {
  const flat = (color: string, roughness = 0.8, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const glow = (color: string, intensity: number) =>
    new THREE.MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: intensity });
  return {
    cobble: surface(blocks(6, 6, 260, 8, 34, 3), 7, 2.5, { roughness: 0.32, metalness: 0.15 }),
    brick: surface(blocks(10, 4, 275, 10, 30, 2), 11, 2, { roughness: 0.85 }),
    planks: surface(blocks(8, 2, 20, 28, 24, 1), 5, 1.2, { roughness: 0.45 }),
    paper: surface(blocks(2, 8, 285, 24, 25, 1), 9, 0.4, { roughness: 0.9 }),
    soil: flat('#1b1a20', 0.95),
    stone: flat('#565062', 0.7),
    trim: flat('#2a2533', 0.6),
    iron: flat('#14121a', 0.45, 0.8),
    wood: flat('#2b1b18', 0.55),
    bark: flat('#1c1718', 1),
    leaf: flat('#141c1c', 1),
    brass: flat('#a08a55', 0.35, 0.9),
    rug: flat('#3b1029', 0.95),
    paperNote: flat('#d8d0bd', 0.9, 0, { emissive: '#3a352c' }),
    windowWarm: glow('#ffb765', 1.1),
    windowViolet: glow('#8a4dff', 1.5),
    flame: glow('#ffd08a', 4),
    city: glow('#6f7ad0', 0.9),
  };
}
export type Materials = ReturnType<typeof createMaterials>;
