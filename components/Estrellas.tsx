// Puntaje con estrellas (5), relleno según el valor.
export function Estrellas({ valor, size = 18 }: { valor: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${valor.toFixed(1)} de 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const lleno = Math.max(0, Math.min(1, valor - (i - 1)));
        return (
          <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
            <defs>
              <linearGradient id={`e${i}-${Math.round(lleno * 100)}`}>
                <stop offset={`${lleno * 100}%`} stopColor="#E8A33D" />
                <stop offset={`${lleno * 100}%`} stopColor="#E2DDD1" />
              </linearGradient>
            </defs>
            <path fill={`url(#e${i}-${Math.round(lleno * 100)})`} d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
          </svg>
        );
      })}
    </span>
  );
}
