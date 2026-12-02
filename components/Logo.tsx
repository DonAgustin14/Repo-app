// Isotipo "ciclo" + logotipo "repo." según el manual de identidad.
export function Isotipo({ size = 32, negativo = false }: { size?: number; negativo?: boolean }) {
  const fondo = negativo ? "#F6F3EC" : "#0F3D2E";
  const trazo = negativo ? "#0F3D2E" : "#F6F3EC";
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" rx="26" fill={fondo} />
      <path d="M66.7 30.1A26 26 0 1 1 45.5 24.4" fill="none" stroke={trazo} strokeWidth="10" strokeLinecap="round" />
      <path d="M54.4 22.8L44.3 17.5L46.7 31.3Z" fill={trazo} stroke={trazo} strokeWidth="2" strokeLinejoin="round" />
      <circle cx="50" cy="50" r="9" fill="#E8A33D" />
    </svg>
  );
}

export function Logo({ negativo = false, size = 28 }: { negativo?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2" aria-label="repo.">
      <Isotipo size={size} negativo={negativo} />
      <span
        className="font-extrabold leading-none"
        style={{ fontSize: size * 0.9, letterSpacing: "-0.055em", color: negativo ? "#F6F3EC" : "#0F3D2E" }}
      >
        repo<span className="text-azafran">.</span>
      </span>
    </span>
  );
}
