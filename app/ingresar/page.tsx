"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/Logo";

export default function Ingresar() {
  const [email, setEmail] = useState("");
  const [estado, setEstado] = useState<"listo" | "enviando" | "enviado" | "error">("listo");

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEstado("enviando");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setEstado(error ? "error" : "enviado");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-8 px-6 py-10">
      <div className="flex flex-col gap-3">
        <Logo size={40} />
        <p className="text-lg text-piedra">El mercado de insumos para la gastronomía profesional.</p>
      </div>

      {estado === "enviado" ? (
        <div className="tarjeta flex flex-col gap-2">
          <h1 className="text-xl font-extrabold">Revisá tu correo</h1>
          <p className="text-[15px]">
            Te mandamos un enlace a <strong>{email}</strong>. Abrilo desde este mismo dispositivo para entrar.
          </p>
          <button type="button" className="mt-2 text-left text-sm font-bold text-hoja underline" onClick={() => setEstado("listo")}>
            Usar otro correo
          </button>
        </div>
      ) : (
        <form onSubmit={enviar} className="flex flex-col gap-4">
          <h1 className="text-2xl font-extrabold">Entrá a repo.</h1>
          <div>
            <label className="etiqueta" htmlFor="email">Correo electrónico</label>
            <input id="email" type="email" required autoComplete="email" className="campo" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nombre@tucocina.com.ar" />
            <p className="ayuda">Te mandamos un enlace para entrar. Sin contraseñas.</p>
          </div>
          {estado === "error" && (
            <p role="alert" className="text-sm text-error">No pudimos enviar el enlace. Revisá el correo y probá de nuevo.</p>
          )}
          <button type="submit" className="btn-principal" disabled={estado === "enviando"}>
            {estado === "enviando" ? "Enviando…" : "Enviarme el enlace"}
          </button>
        </form>
      )}

      <p className="text-center text-sm font-bold text-despensa">Reponé sin vueltas.</p>
    </main>
  );
}
