"use client";

import { useEffect, useRef, useState } from "react";

// Patrón "Constelación": pares de puntos, algunos en azul claro.
export function Constellation() {
  const ref = useRef<SVGSVGElement>(null);
  const [dots, setDots] = useState<{ x: number; y: number; c: string }[]>([]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const g = 86;
    const ro = new ResizeObserver(() => {
      const W = el.clientWidth, H = el.clientHeight;
      const out: { x: number; y: number; c: string }[] = [];
      for (let y = g / 2; y < H; y += g)
        for (let x = g / 2; x < W; x += g) {
          const k = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
          out.push({ x, y, c: Math.abs(k) < 0.1 ? "#5B8DFF" : "#1c3358" });
        }
      setDots(out);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <svg className="dots" ref={ref} aria-hidden="true">
      {dots.map((d) => (
        <g key={`${d.x}-${d.y}`} fill={d.c}>
          <circle cx={d.x - 6} cy={d.y} r={4} />
          <circle cx={d.x + 6} cy={d.y} r={4} />
        </g>
      ))}
    </svg>
  );
}
