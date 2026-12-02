"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Msg = { id: string; autor_id: string; texto: string; created_at: string; pendiente?: boolean };

// Chat del pedido en vivo: envía sin recargar y recibe al instante (Realtime),
// con una consulta cada 5 s como respaldo por si el tiempo real no está disponible.
export function Chat({ orderId, userId, iniciales }: { orderId: string; userId: string; iniciales: Msg[] }) {
  const [msgs, setMsgs] = useState<Msg[]>(iniciales);
  const [texto, setTexto] = useState("");
  const [error, setError] = useState("");
  const fin = useRef<HTMLLIElement>(null);
  const supabase = useRef(createClient()).current;

  function sumar(nuevos: Msg[]) {
    setMsgs((prev) => {
      const ids = new Set(prev.filter((m) => !m.pendiente).map((m) => m.id));
      const sinPend = prev.filter((m) => !m.pendiente || !nuevos.some((n) => n.texto === m.texto && n.autor_id === m.autor_id));
      const agregar = nuevos.filter((n) => !ids.has(n.id));
      if (!agregar.length && sinPend.length === prev.length) return prev;
      return [...sinPend, ...agregar].sort((a, b) => a.created_at.localeCompare(b.created_at));
    });
  }

  useEffect(() => {
    const canal = supabase
      .channel(`pedido-${orderId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `order_id=eq.${orderId}` }, (p) =>
        sumar([p.new as Msg])
      )
      .subscribe();
    const t = setInterval(async () => {
      const { data } = await supabase.from("messages").select("id, autor_id, texto, created_at").eq("order_id", orderId).order("created_at");
      if (data) sumar(data as Msg[]);
    }, 5000);
    return () => {
      clearInterval(t);
      supabase.removeChannel(canal);
    };
  }, [orderId, supabase]);

  useEffect(() => {
    fin.current?.scrollIntoView({ block: "nearest" });
  }, [msgs.length]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const t = texto.trim();
    if (!t) return;
    setTexto("");
    setError("");
    const temp: Msg = { id: `tmp-${Date.now()}`, autor_id: userId, texto: t, created_at: new Date().toISOString(), pendiente: true };
    setMsgs((prev) => [...prev, temp]);
    const { data, error } = await supabase.from("messages").insert({ order_id: orderId, autor_id: userId, texto: t }).select("id, autor_id, texto, created_at").single();
    if (error || !data) {
      setMsgs((prev) => prev.filter((m) => m.id !== temp.id));
      setTexto(t);
      setError("No pudimos enviar el mensaje. Probá de nuevo.");
      return;
    }
    setMsgs((prev) => {
      const sin = prev.filter((m) => m.id !== temp.id);
      return sin.some((m) => m.id === data.id) ? sin : [...sin, data as Msg];
    });
  }

  return (
    <section id="chat" className="flex flex-col gap-3">
      <h2 className="seccion">Mensajes del pedido</h2>
      {!msgs.length && <p className="text-sm text-piedra">Todavía no hay mensajes. Usá este chat para coordinar día y hora de entrega.</p>}
      <ul className="flex flex-col gap-2" aria-live="polite">
        {msgs.map((m) => {
          const mio = m.autor_id === userId;
          return (
            <li key={m.id} className={`max-w-[85%] rounded-md px-3.5 py-2.5 text-[15px] ${mio ? "self-end bg-despensa text-white" : "self-start border border-arena bg-white"} ${m.pendiente ? "opacity-70" : ""}`}>
              <p className="whitespace-pre-wrap break-words">{m.texto}</p>
              <p className={`mt-1 text-[11px] ${mio ? "text-[#C9D6CF]" : "text-piedra"}`}>
                {m.pendiente ? "Enviando…" : new Date(m.created_at).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
              </p>
            </li>
          );
        })}
        <li ref={fin} aria-hidden="true" />
      </ul>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <form onSubmit={enviar} className="flex gap-2">
        <label htmlFor="texto" className="sr-only">Mensaje</label>
        <input id="texto" value={texto} onChange={(e) => setTexto(e.target.value)} className="campo" placeholder="Escribí un mensaje" autoComplete="off" />
        <button type="submit" className="btn-principal w-28 shrink-0" disabled={!texto.trim()}>Enviar</button>
      </form>
    </section>
  );
}
