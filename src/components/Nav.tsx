"use client";

import { useEffect, useState } from "react";
import { Wordmark } from "./Logo";

export function Nav() {
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav className={solid ? "solid" : undefined}>
      <div className="nav">
        <Wordmark />
        <ul>
          <li><a href="#servicios">Servicios</a></li>
          <li><a href="#proceso">Cómo trabajamos</a></li>
          <li><a href="#equipo">Equipo</a></li>
        </ul>
        <a className="btn sm" href="#contacto">Hablemos</a>
      </div>
    </nav>
  );
}
