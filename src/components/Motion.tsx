"use client";

import { useEffect } from "react";

// Capa de movimiento de la página, mínima a propósito. El contenido se ve sin JS: la entrada del
// hero solo se anima bajo html.js, que se pone aquí. Además, la línea del proceso se llena con el
// scroll y marca cada etapa al pasar.
export function Motion() {
  useEffect(() => {
    document.documentElement.classList.add("js");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const steps = document.querySelector<HTMLElement>(".steps");
    const items = Array.from(document.querySelectorAll<HTMLElement>(".step"));
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!steps) return;
        const r = steps.getBoundingClientRect();
        const vh = window.innerHeight;
        const p = reduce ? 1 : Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.55)));
        steps.style.setProperty("--p", p.toFixed(3));
        items.forEach((s, i) => s.classList.toggle("lit", p >= (i + 0.2) / items.length));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return null;
}
