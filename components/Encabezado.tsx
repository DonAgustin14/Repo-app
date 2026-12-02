import Link from "next/link";
import { Logo } from "./Logo";

export function Encabezado({ titulo, volver, sub }: { titulo?: string; volver?: string; sub?: string }) {
  return (
    <header className="sticky top-0 z-10 bg-despensa text-white">
      <div className="mx-auto flex min-h-[60px] max-w-xl items-center gap-2 px-3">
        {volver ? (
          <Link href={volver} aria-label="Volver" className="flex h-11 w-11 items-center justify-center text-white">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
          </Link>
        ) : (
          <Link href="/inicio" className="px-1 no-underline"><Logo negativo size={26} /></Link>
        )}
        {titulo && (
          <div className="flex min-w-0 flex-col">
            <h1 className="truncate text-[19px] font-bold">{titulo}</h1>
            {sub && <span className="truncate text-[13px] text-[#C9D6CF]">{sub}</span>}
          </div>
        )}
        <Link href="/cuenta" aria-label="Mi cuenta" className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center text-white">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
        </Link>
      </div>
    </header>
  );
}

export function Pagina({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto flex max-w-xl flex-col gap-6 px-5 pb-28 pt-5">{children}</main>;
}

export function Aviso({ tipo = "error", children }: { tipo?: "error" | "ok"; children: React.ReactNode }) {
  const c = tipo === "error" ? "border-error/30 bg-[#FBEAE8] text-error" : "border-exito/30 bg-menta text-despensa";
  return <p role={tipo === "error" ? "alert" : "status"} className={`rounded-sm border px-3.5 py-3 text-sm ${c}`}>{children}</p>;
}
