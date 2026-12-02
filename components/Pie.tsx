export function Salir() {
  return (
    <form action="/salir" method="post" className="pt-4 text-center">
      <button type="submit" className="min-h-[44px] text-sm font-bold text-piedra underline">Cerrar sesión</button>
    </form>
  );
}
