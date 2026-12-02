"use client";
import { useFormStatus } from "react-dom";

export function Enviar({ children, clase = "btn-principal" }: { children: React.ReactNode; clase?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={clase} disabled={pending} aria-busy={pending}>
      {pending ? "Enviando…" : children}
    </button>
  );
}
