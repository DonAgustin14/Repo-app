"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requerirNegocio } from "@/lib/sesion";
import { CRITERIOS_AL_CLIENTE, CRITERIOS_AL_PROVEEDOR } from "@/lib/criterios";
import { enviarCorreo, urlApp } from "@/lib/avisos";

export async function enviarMensaje(orderId: string, f: FormData) {
  const { supabase, user } = await requerirNegocio();
  const texto = String(f.get("texto") ?? "").trim();
  if (texto) {
    const { error } = await supabase.from("messages").insert({ order_id: orderId, autor_id: user.id, texto });
    if (error) redirect(`/pedidos/${orderId}?error=${encodeURIComponent("No pudimos enviar el mensaje.")}`);
  }
  revalidatePath(`/pedidos/${orderId}`);
  redirect(`/pedidos/${orderId}#chat`);
}

export async function marcarRecibido(orderId: string) {
  const { supabase, negocio } = await requerirNegocio();
  const { data: o } = await supabase.from("orders").select("id, demand_id, comprador_id").eq("id", orderId).maybeSingle();
  if (!o || o.comprador_id !== negocio.id) redirect(`/pedidos/${orderId}`);
  await supabase.from("orders").update({ estado: "entregado", entregado_at: new Date().toISOString() }).eq("id", orderId);
  if (o.demand_id) await supabase.from("demands").update({ estado: "entregada" }).eq("id", o.demand_id);
  revalidatePath(`/pedidos/${orderId}`);
  redirect(`/pedidos/${orderId}?recibido=1`);
}

export async function calificar(orderId: string, f: FormData) {
  const { supabase, negocio } = await requerirNegocio();
  const volver = (m: string) => redirect(`/pedidos/${orderId}?error=${encodeURIComponent(m)}#calificar`);
  const { data: o } = await supabase.from("orders").select("id, estado, comprador_id, proveedor_id").eq("id", orderId).maybeSingle();
  if (!o) return volver("No encontramos el pedido.");
  if (o.estado !== "entregado") return volver("Se puede calificar cuando el pedido está recibido.");

  const soyComprador = o.comprador_id === negocio.id;
  const criterios = soyComprador ? CRITERIOS_AL_PROVEEDOR : CRITERIOS_AL_CLIENTE;
  const puntajes: Record<string, number> = {};
  for (const c of criterios) {
    const v = Number(f.get(c.k));
    if (!(v >= 1 && v <= 5)) return volver("Calificá todos los criterios, de 1 a 5.");
    puntajes[c.k] = v;
  }
  const valores = Object.values(puntajes);
  const promedio = Math.round((valores.reduce((a, b) => a + b, 0) / valores.length) * 100) / 100;

  const { error } = await supabase.from("reviews").insert({
    order_id: orderId,
    autor_business_id: negocio.id,
    destino_business_id: soyComprador ? o.proveedor_id : o.comprador_id,
    puntajes,
    promedio,
    comentario: String(f.get("comentario") ?? "").trim() || null,
  });
  if (error) return volver(error.code === "23505" ? "Ya calificaste este pedido." : "No pudimos guardar la calificación. Probá de nuevo.");

  // Si la otra parte ya había calificado, se publican las dos: avisamos a cada uno con cuánto lo calificaron.
  const otro = soyComprador ? o.proveedor_id : o.comprador_id;
  const { data: suya } = await supabase.from("reviews").select("promedio").eq("order_id", orderId).eq("autor_business_id", otro).maybeSingle();
  if (suya) {
    const { data: partes } = await supabase.rpc("contacto_pedido", { p_order: orderId });
    const yo = partes?.find((p: { rol: string }) => p.rol === (soyComprador ? "comprador" : "proveedor"));
    const ella = partes?.find((p: { rol: string }) => p.rol === (soyComprador ? "proveedor" : "comprador"));
    const url = `${urlApp()}/cuenta#reputacion`;
    const texto = (quien: string, nota: number) =>
      `${quien} te calificó con ${nota.toFixed(1)} de 5 por el pedido que hicieron en repo.\n\nMirá el detalle y tu reputación: ${url}\n\nrepo. · Reponé sin vueltas.`;
    await Promise.all([
      enviarCorreo({ para: yo?.email, asunto: `Te calificaron con ${Number(suya.promedio).toFixed(1)}`, texto: texto(ella?.negocio ?? "La otra parte", Number(suya.promedio)) }),
      enviarCorreo({ para: ella?.email, asunto: `Te calificaron con ${promedio.toFixed(1)}`, texto: texto(yo?.negocio ?? "La otra parte", promedio) }),
    ]);
  }
  revalidatePath(`/pedidos/${orderId}`);
  redirect(`/pedidos/${orderId}?calificado=1#calificar`);
}
