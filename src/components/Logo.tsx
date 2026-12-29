import { LETTERS, WORDMARK_VIEWBOX } from "./wordmark";

// Logo "Pieza": al anillo de la ö le falta un cuarto y la pieza azul lo completa.
// La diéresis va del mismo color que la pieza.
// Geometría en unidades de anillo = 100. Azul: #1F5BFF sobre claro, #5B8DFF sobre oscuro.
export const COBALT = "#1F5BFF";
export const SKY = "#5B8DFF";

export function OPaths({ ring, piece }: { ring: string; piece: string }) {
  return (
    <>
      <path d="M50 87.5A37.5 37.5 0 1 1 87.5 50" fill="none" stroke={ring} strokeWidth="25" />
      <path d="M95 57.5A37.5 37.5 0 0 1 57.5 95" fill="none" stroke={piece} strokeWidth="25" />
      <circle cx="25" cy="-25" r="13" fill={piece} />
      <circle cx="75" cy="-25" r="13" fill={piece} />
    </>
  );
}

// El símbolo solo, para fondos oscuros.
export function OSymbol({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="-9 -40 118 149" aria-hidden="true">
      <OPaths ring="#fff" piece={SKY} />
    </svg>
  );
}

// Anillo por cuartos: se completa conforme avanza el proceso (1 a 4).
export function QuarterRing({ filled }: { filled: number }) {
  return (
    <svg className="ring" viewBox="0 0 68 68" aria-hidden="true">
      {[0, 1, 2, 3].map((q) => (
        <path
          key={q}
          d="M36 7.6A26.5 26.5 0 0 1 60.4 32"
          fill="none"
          stroke={q < filled ? SKY : "#2b4367"}
          strokeWidth="15"
          transform={`rotate(${q * 90} 34 34)`}
        />
      ))}
    </svg>
  );
}

export function Wordmark({ size, dark }: { size?: number; dark?: boolean }) {
  return (
    <a
      className={dark ? "wm dark" : "wm"}
      href="#top"
      aria-label="Lösung, inicio"
      style={size ? { fontSize: size } : undefined}
    >
      <svg viewBox={WORDMARK_VIEWBOX} aria-hidden="true">
        <path d={LETTERS} fill="currentColor" />
        <g transform="translate(564 -512) scale(5.24)">
          <OPaths ring="currentColor" piece={dark ? COBALT : SKY} />
        </g>
      </svg>
    </a>
  );
}
