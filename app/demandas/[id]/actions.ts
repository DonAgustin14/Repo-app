"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requerirNegocio } from "@/lib/sesion";
import { enviarCorreo, urlApp } from "@/lib/avisos";
import { pesos } from "@/lib/datos";

const t = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function enviarOferta(demandId: string, f: FormData) {
  const { supabase, negocio } = await requerirNegocio();
  const volver = (m: string) => redirect(`/demandas/${demandId}?error=${encodeURIComponent(m)}`);
  if (negocio.tipo !== "proveedor") volver("Solo los proveedores pueden ofertar.");

  const { data: d } = await supabase.from("demandas_abiertas").select("cantidad").eq("id", demandId).maybeSingle();
  if (!d) return volver("Esta demanda ya no recibe ofertas.");

  const precio = Number(t(f, "precio_unitario"));
  const parcial = t(f, "cubre") === "parcial";
  const cantidad = parcial ? Number(t(f, "cantidad_cubre")) : Number(d.cantidad);
  const iva = t(f, "iva") !== "no";
  const envio = Number(t(f, "costo_envio") || 0);
  const validezH = Number(t(f, "validez")) || 72;
  if (!(precio > 0)) volver("Poné un precio por unidad mayor a cero.");
  if (!(cantidad > 0) || cantidad > Number(d.cantidad)) volver("La cantidad que cubrís tiene que ser mayor a cero y no superar lo pedido.");

  // Precio total final con IVA y envío, para que el cliente compare de igual a igual
  const total = Math.round((precio * cantidad * (iva ? 1 : 1.21) + envio) * 100) / 100;

  const { error } = await supabase.from("offers").insert({
    demand_id: demandId,
    business_id: negocio.id,
    producto_ofrecido: t(f, "producto_ofrecido"),
    precio_unitario: precio,
    iva_incluido: iva,
    cantidad_cubre: cantidad,
    costo_envio: envio,
    precio_total_final: total,
    plazo_entrega: t(f, "plazo_entrega"),
    condiciones_pago: t(f, "condiciones_pago"),
    valida_hasta: new Date(Date.now() + validezH * 36e5).toISOString(),
    factura: t(f, "factura"),
    comentarios: t(f, "comentarios") || null,
  });
  if (error) volver(error.code === "23505" ? "Ya enviaste una oferta para esta demanda." : "No pudimos enviar la oferta. Probá de nuevo.");
  revalidatePath(`/demandas/${demandId}`);
  redirect(`/demandas/${demandId}?enviada=1`);
}

export async function aceptarOferta(demandId: string, offerId: string) {
  const { supabase, negocio } = await requerirNegocio();
  const volver = (m: string) => redirect(`/demandas/${demandId}?error=${encodeURIComponent(m)}`);

  const { data: dem } = await supabase
    .from("demands")
    .select("id, estado, producto, cantidad, unidad, entregar_antes, franja_recepcion")
    .eq("id", demandId)
    .eq("business_id", negocio.id)
    .maybeSingle();
  if (!dem) return volver("No encontramos la demanda.");
  if (dem.estado === "adjudicada") return volver("Esta demanda ya tiene una oferta aceptada.");

  const { data: of } = await supabase
    .from("offers")
    .select("id, business_id, precio_total_final, precio_unitario, cantidad_cubre, plazo_entrega, condiciones_pago, factura, producto_ofrecido")
    .eq("id", offerId)
    .eq("demand_id", demandId)
    .maybeSingle();
  if (!of) return volver("No encontramos la oferta.");

  const r1 = await supabase.from("offers").update({ estado: "aceptada" }).eq("id", offerId);
  const r2 = await supabase.from("offers").update({ estado: "rechazada" }).eq("demand_id", demandId).neq("id", offerId);
  const r3 = await supabase.from("demands").update({ estado: "adjudicada" }).eq("id", demandId);
  // Copia de lo acordado: las dos partes la ven aunque la demanda ya esté cerrada
  const detalle = {
    producto: dem.producto,
    ofrecido: of.producto_ofrecido,
    cantidad: Number(of.cantidad_cubre),
    unidad: dem.unidad,
    precio_unitario: Number(of.precio_unitario),
    entregar_antes: dem.entregar_antes,
    franja: dem.franja_recepcion,
    plazo: of.plazo_entrega,
    pago: of.condiciones_pago,
    factura: of.factura,
  };
  const { data: pedido, error: e4 } = await supabase
    .from("orders")
    .insert({
      origen: "demanda",
      demand_id: demandId,
      offer_id: offerId,
      comprador_id: negocio.id,
      proveedor_id: of.business_id,
      total: of.precio_total_final,
      detalle,
    })
    .select("id")
    .single();
  if (r1.error || r2.error || r3.error || e4 || !pedido) return volver("No pudimos aceptar la oferta. Probá de nuevo.");

  // Aviso por correo a las dos partes (si está configurado el envío)
  const { data: partes } = await supabase.rpc("contacto_pedido", { p_order: pedido.id });
  const url = `${urlApp()}/pedidos/${pedido.id}`;
  const comprador = partes?.find((p: { rol: string }) => p.rol === "comprador");
  const proveedor = partes?.find((p: { rol: string }) => p.rol === "proveedor");
  const resumen = `${dem.producto} · ${Number(of.cantidad_cubre)} ${dem.unidad} · total ${pesos(of.precio_total_final)}`;
  await Promise.all([
    enviarCorreo({
      para: proveedor?.email,
      asunto: `${comprador?.negocio ?? "Un cliente"} aceptó tu oferta`,
      texto: `${comprador?.negocio ?? "El cliente"} aceptó tu oferta en repo.\n\n${resumen}\n\nCoordiná la entrega desde acá: ${url}\n\nrepo. · Reponé sin vueltas.`,
    }),
    enviarCorreo({
      para: comprador?.email,
      asunto: `Pedido confirmado con ${proveedor?.negocio ?? "el proveedor"}`,
      texto: `Aceptaste la oferta de ${proveedor?.negocio ?? "el proveedor"}.\n\n${resumen}\n\nDatos de contacto y chat del pedido: ${url}\n\nrepo. · Reponé sin vueltas.`,
    }),
  ]);

  revalidatePath(`/demandas/${demandId}`);
  redirect(`/pedidos/${pedido.id}?nuevo=1`);
}
