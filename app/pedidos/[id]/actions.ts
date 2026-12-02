"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requerirNegocio } from "@/lib/sesion";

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
