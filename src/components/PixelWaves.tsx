"use client";

import { useEffect, useRef } from "react";

// Fondo animado del hero: misma animación que olas-pixel.html.
// Se pausa fuera de pantalla y queda quieta con "reducir movimiento".

const CELL = 6; // tamaño en px de cada "pixel" pequeño
const SPEED = 0.35; // velocidad de las olas
const NAVY = [4, 15, 34];
const BLUE = [22, 38, 72]; // cuadritos azulados en la zona oscura
const DEEP = [18, 48, 116]; // transición
const COBALT = [38, 98, 255];
const HOT = [226, 235, 250]; // crestas brillantes

// Matriz Bayer 4x4 para el tramado (dithering)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

type RGB = number[];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// Ruido barato: suma de senos
function noise(x: number, y: number, t: number) {
  return (
    (Math.sin(x * 9.1 + t * 1.3) * Math.cos(y * 7.3 - t * 0.9) +
      Math.sin((x + y) * 13.7 - t * 1.7) * 0.5 +
      Math.sin(x * 23.0 - y * 19.0 + t * 2.1) * 0.25) /
    1.75
  );
}

// Intensidad 0..1 del campo naranja en (u,v) normalizados
function field(u: number, v: number, t: number, aspect: number) {
  const curve =
    1.02 - 0.85 * Math.pow(u, 1.6) + 0.06 * Math.sin(u * 5.0 - t * 1.1) + 0.035 * Math.sin(u * 11.0 + t * 1.6);
  const d = v - curve + 0.045 * noise(u * aspect, v, t);
  const f = smooth(-0.22, 0.3, d);
  const r1 = d - 0.05 - 0.03 * Math.sin(u * 7.0 - t * 2.0);
  const r2 = d - 0.17 - 0.04 * Math.sin(u * 4.0 + t * 1.4);
  const ridge =
    Math.exp(-(r1 * r1) / 0.0009) * (0.55 + 0.45 * Math.sin(u * 14 - t * 3)) +
    Math.exp(-(r2 * r2) / 0.0016) * 0.5;
  return { f: Math.min(1, f + ridge * 0.35 * (1 - f * 0.5)), ridge };
}

function colorFor(f: number, ridge: number, jitter: number): RGB {
  let c = f < 0.5 ? mix(NAVY, DEEP, f / 0.5) : mix(DEEP, COBALT, (f - 0.5) / 0.5);
  if (ridge > 0.2) c = mix(c, HOT, Math.min(1, ridge - 0.2) * 0.6);
  const j = 1 + jitter * 0.12;
  return [c[0] * j, c[1] * j, c[2] * j];
}

export function PixelWaves() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const buf = document.createElement("canvas");
    const bctx = buf.getContext("2d");
    if (!ctx || !bctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let W = 0, H = 0, raf = 0, running = true;
    let img: ImageData | null = null;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width));
      canvas.height = Math.max(1, Math.round(r.height));
      W = Math.ceil(canvas.width / CELL);
      H = Math.ceil(canvas.height / CELL);
      buf.width = W;
      buf.height = H;
      img = bctx.createImageData(W, H);
      ctx.imageSmoothingEnabled = false;
    };

    const draw = (ms: number) => {
      if (!img) return;
      const data = img.data, aspect = W / H;
      const t = ms * 0.001 * SPEED * 2;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const base = field(x / W, y / H, t, aspect);
          // Bloques más grandes donde el naranja es intenso
          const s = base.f > 0.82 ? 4 : base.f > 0.6 ? 2 : 1;
          let col: RGB;
          if (s > 1) {
            const bx = Math.floor(x / s) * s, by = Math.floor(y / s) * s;
            const fb = field((bx + s / 2) / W, (by + s / 2) / H, t, aspect);
            const jit = hash(bx, by + Math.floor(t * 0.8 + hash(bx, by) * 3)) - 0.5;
            col = colorFor(fb.f, fb.ridge, jit);
          } else if (base.f * 1.25 > BAYER[(y & 3) * 4 + (x & 3)]) {
            // Tramado tipo tablero en la transición
            col = colorFor(Math.max(base.f, 0.35 + base.f * 0.6), base.ridge, hash(x, y) - 0.5);
          } else {
            // Zona oscura con algunos cuadritos azulados
            col = hash(x >> 1, y >> 1) < 0.35 * smooth(0, 0.3, base.f) ? BLUE : NAVY;
          }
          const i = (y * W + x) * 4;
          data[i] = col[0];
          data[i + 1] = col[1];
          data[i + 2] = col[2];
          data[i + 3] = 255;
        }
      }
      bctx.putImageData(img, 0, 0);
      ctx.drawImage(buf, 0, 0, W * CELL, H * CELL);
    };

    const frame = (ms: number) => {
      if (running && !reduce.matches) draw(ms);
      raf = requestAnimationFrame(frame);
    };

    const ro = new ResizeObserver(() => {
      resize();
      draw(performance.now());
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => (running = e.isIntersecting));
    io.observe(canvas);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" />;
}
