// La ö de la marca: anillo + dos puntos, en naranja.
// Provisional hasta tener el logo vectorizado.
export function OSymbol({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 130" aria-hidden="true">
      <circle cx="50" cy="84" r="32" fill="none" stroke="#FF7A24" strokeWidth="24" />
      <circle cx="28" cy="20" r="15" fill="#FF7A24" />
      <circle cx="72" cy="20" r="15" fill="#FF7A24" />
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
      L<OSymbol />sung
    </a>
  );
}
