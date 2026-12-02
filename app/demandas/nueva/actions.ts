"use server";
import { redirect } from "next/navigation";
import { requerirNegocio } from "@/lib/sesion";

const t = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function publicarDemanda(f: FormData) {
  const { supabase, negocio } = await requerirNegocio();
  const fallar = (m: string) => redirect(`/demandas/nueva?error=${encodeURIComponent(m)}`);

  const cantidad = Number(t(f, "cantidad"));
  const horas = Number(t(f, "cierre")) || 48;
  if (!t(f, "producto") || !(cantidad > 0)) fallar("Completá el producto y una cantidad mayor a cero.");
  if (!t(f, "address_id")) fallar("Necesitás una dirección de entrega.");
  if (!t(f, "entregar_antes")) fallar("Elegí la fecha límite de entrega.");

  const { data, error } = await supabase
    .from("demands")
    .insert({
      business_id: negocio.id,
      category_id: Number(t(f, "category_id")),
      producto: t(f, "producto"),
      especificaciones: t(f, "especificaciones") || null,
      cantidad,
      unidad: t(f, "unidad"),
      frecuencia: t(f, "frecuencia") || "unica",
      address_id: t(f, "address_id"),
      entregar_antes: t(f, "entregar_antes"),
      franja_recepcion: t(f, "franja") || null,
      presupuesto_ref: t(f, "presupuesto") ? Number(t(f, "presupuesto")) : null,
      pago_preferido: t(f, "pago"),
      factura: t(f, "factura"),
      cierre_ofertas: new Date(Date.now() + horas * 36e5).toISOString(),
      estado: "abierta",
    })
    .select("id")
    .single();
  if (error || !data) return fallar("No pudimos publicar la demanda. Revisá los datos y probá de nuevo.");
  redirect(`/demandas/${data.id}?publicada=1`);
}
