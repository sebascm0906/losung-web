"use client";

import { useEffect, useRef } from "react";

// Fondo del hero: cubos 3D que caen y se apilan formando la ola azul, con crestas casi blancas.
// La ola usa el mismo campo que olas-pixel.html; donde la ola llega, cae un cubo;
// donde se retira, el cubo se suelta y se desvanece. De vez en cuando un cubo
// se cae y otro nuevo vuelve a caer en su lugar.

const SPEED = 0.18; // velocidad de la ola (más bajo = más calmado)
const GRAVITY = 2400; // px/s²
const NAVY: RGB = [4, 15, 34];
const DEEP: RGB = [18, 48, 116];
const COBALT: RGB = [38, 98, 255];
const FOAM: RGB = [226, 235, 250];

type RGB = [number, number, number];
type Cube = { th: number; seed: number; on: boolean; y: number; vy: number; a: number; mode: 0 | 1 | 2 | 3; delay: number };
// mode: 0 vacío · 1 cayendo · 2 asentado · 3 soltándose

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const rgb = (c: RGB, k = 1) => `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x: number, y: number, t: number) {
  return (
    (Math.sin(x * 9.1 + t * 1.3) * Math.cos(y * 7.3 - t * 0.9) +
      Math.sin((x + y) * 13.7 - t * 1.7) * 0.5 +
      Math.sin(x * 23.0 - y * 19.0 + t * 2.1) * 0.25) /
    1.75
  );
}
function field(u: number, v: number, t: number, aspect: number) {
  const curve =
    1.02 - 0.85 * Math.pow(u, 1.6) + 0.06 * Math.sin(u * 5.0 - t * 1.1) + 0.035 * Math.sin(u * 11.0 + t * 1.6);
  const d = v - curve + 0.045 * noise(u * aspect, v, t);
  const f = smooth(-0.22, 0.3, d);
  const r1 = d - 0.05 - 0.03 * Math.sin(u * 7.0 - t * 2.0);
  const ridge = Math.exp(-(r1 * r1) / 0.0009) * (0.55 + 0.45 * Math.sin(u * 14 - t * 3));
  return { f: Math.min(1, f + ridge * 0.3 * (1 - f * 0.5)), ridge };
}

export function CubeRain() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let W = 0, H = 0, S = 26, cols = 0, rows = 0, raf = 0, running = true, last = 0, clock = 0;
    let cubes: Cube[] = [];

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width;
      H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      S = W < 700 ? 18 : 26;
      cols = Math.ceil(W / S) + 1;
      rows = Math.ceil(H / S) + 2;
      cubes = Array.from({ length: cols * rows }, (_, k) => {
        const i = k % cols, j = (k / cols) | 0;
        return { th: 0.32 + hash(i, j) * 0.34, seed: hash(j + 7, i + 3), on: false, y: 0, vy: 0, a: 0, mode: 0, delay: hash(i * 3, j * 5) * 1.4 + (cols - i) * 0.012 };
      });
      clock = 0;
    };

    const step = (dt: number) => {
      clock += dt;
      const t = clock * SPEED * 0.7, aspect = W / H, still = reduce.matches;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const c = cubes[j * cols + i];
          const { f } = field((i + 0.5) / cols, (j + 0.5) / rows, still ? 0 : t, aspect);
          const want = c.mode === 2 || c.mode === 1 ? f > c.th - 0.12 : f > c.th; // margen amplio: menos cubos entrando y saliendo

          if (still) {
            c.mode = want ? 2 : 0; c.y = 0; c.a = 1;
            continue;
          }
          if (c.mode === 0 && want && clock > c.delay) {
            if (clock < 3 && c.seed < 0.8) {
              // Entrada: la mayoría aparece en su lugar; solo 1 de cada 5 cae
              c.mode = 2; c.a = 0; c.y = 0; c.vy = 0;
            } else {
              c.mode = 1; c.a = 1; c.vy = 0;
              c.y = -(H * (0.2 + c.seed * 0.35));
            }
          } else if ((c.mode === 1 || c.mode === 2) && !want) {
            c.mode = 3; c.vy = -120 - c.seed * 120;
          } else if (c.mode === 2 && Math.random() < 0.00006) {
            c.mode = 3; c.vy = -200 - c.seed * 160; // se suelta y luego cae otro en su lugar
          }

          if (c.mode === 2 && c.a < 1) {
            c.a = Math.min(1, c.a + dt * 1.6); // aparece suave
          } else if (c.mode === 1) {
            c.vy += GRAVITY * dt;
            c.y += c.vy * dt;
            if (c.y >= 0) {
              c.y = 0;
              c.vy = -c.vy * 0.22;
              if (Math.abs(c.vy) < 60) { c.vy = 0; c.mode = 2; }
            }
          } else if (c.mode === 3) {
            c.vy += GRAVITY * dt;
            c.y += c.vy * dt;
            c.a -= dt * 2.2;
            if (c.a <= 0) { c.mode = 0; c.y = 0; c.a = 0; c.delay = 0; }
          }
        }
      }
    };

    const draw = () => {
      ctx.fillStyle = rgb(NAVY);
      ctx.fillRect(0, 0, W, H);
      const t = clock * SPEED * 0.7, aspect = W / H;
      // De arriba hacia abajo y de derecha a izquierda: la cara superior y la lateral quedan bien tapadas
      for (let j = 0; j < rows; j++) {
        for (let i = cols - 1; i >= 0; i--) {
          const c = cubes[j * cols + i];
          if (c.mode === 0 || c.a <= 0) continue;
          const { f, ridge } = field((i + 0.5) / cols, (j + 0.5) / rows, reduce.matches ? 0 : t, aspect);
          const k = smooth(c.th - 0.05, c.th + 0.4, f);
          const s = S * (0.42 + 0.5 * k); // cubos más chicos en la orilla de la ola
          const d = s * 0.42;
          const x0 = i * S + (S - s) / 2 - d / 2;
          const y0 = j * S + (S - s) / 2 + d / 2 + c.y;
          if (y0 > H + S || y0 + s < -S) continue;

          let col = k < 0.5 ? mix(mix(NAVY, DEEP, 0.6), DEEP, k / 0.5) : mix(DEEP, COBALT, (k - 0.5) / 0.5);
          if (ridge > 0.25) col = mix(col, FOAM, Math.min(1, ridge - 0.25) * 1.1);
          const j1 = 1 + (c.seed - 0.5) * 0.14;

          ctx.globalAlpha = Math.max(0, Math.min(1, c.a));
          // cara superior
          ctx.fillStyle = rgb(mix(col, FOAM, 0.35), j1 * 1.08);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x0 + d, y0 - d);
          ctx.lineTo(x0 + s + d, y0 - d);
          ctx.lineTo(x0 + s, y0);
          ctx.fill();
          // cara lateral
          ctx.fillStyle = rgb(col, j1 * 0.58);
          ctx.beginPath();
          ctx.moveTo(x0 + s, y0);
          ctx.lineTo(x0 + s + d, y0 - d);
          ctx.lineTo(x0 + s + d, y0 + s - d);
          ctx.lineTo(x0 + s, y0 + s);
          ctx.fill();
          // cara frontal
          ctx.fillStyle = rgb(col, j1 * 0.86);
          ctx.fillRect(x0, y0, s, s);
        }
      }
      ctx.globalAlpha = 1;
    };

    const frame = (ms: number) => {
      const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0;
      last = ms;
      if (running) {
        step(reduce.matches ? 0 : dt);
        draw();
      }
      raf = requestAnimationFrame(frame);
    };

    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      running = e.isIntersecting;
      last = 0;
    });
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
