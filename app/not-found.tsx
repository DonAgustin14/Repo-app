import Link from "next/link";
export default function NoEncontrado() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-6">
      <h1 className="text-2xl font-extrabold">No encontramos lo que buscás</h1>
      <p className="text-piedra">Puede que la demanda haya cerrado o que no tengas acceso.</p>
      <Link href="/inicio" className="btn-principal no-underline">Volver al inicio</Link>
    </main>
  );
}
