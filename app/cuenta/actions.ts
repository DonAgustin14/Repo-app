"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requerirNegocio } from "@/lib/sesion";

const t = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const listo = (m: string, ancla: string) => {
  revalidatePath("/cuenta");
  revalidatePath("/inicio");
  redirect(`/cuenta?ok=${encodeURIComponent(m)}#${ancla}`);
};
const fallar = (m: string, ancla: string) => redirect(`/cuenta?error=${encodeURIComponent(m)}#${ancla}`);

export async function guardarPerfil(f: FormData) {
  const { supabase, user } = await requerirNegocio();
  if (!t(f, "nombre")) return fallar("Completá tu nombre.", "perfil");
  const { error } = await supabase
    .from("profiles")
    .update({ nombre: t(f, "nombre"), telefono: t(f, "telefono") || null })
    .eq("id", user.id);
  if (error) return fallar("No pudimos guardar tus datos. Probá de nuevo.", "perfil");
  listo("Guardamos tus datos.", "perfil");
}

export async function guardarNegocio(f: FormData) {
  const { supabase, negocio } = await requerirNegocio();
  const cuit = t(f, "cuit").replace(/\D/g, "");
  if (!t(f, "razon_social")) return fallar("Completá la razón social.", "negocio");
  if (cuit && cuit.length !== 11) return fallar("El CUIT tiene que tener 11 números.", "negocio");
  const cambios: Record<string, unknown> = {
    razon_social: t(f, "razon_social"),
    nombre_fantasia: t(f, "nombre_fantasia") || null,
    cuit: cuit || null,
    condicion_iva: t(f, "condicion_iva") || null,
    descripcion: t(f, "descripcion") || null,
  };
  if (negocio.tipo === "proveedor") cambios.pedido_minimo = t(f, "pedido_minimo") ? Number(t(f, "pedido_minimo")) : null;
  const { error } = await supabase.from("businesses").update(cambios).eq("id", negocio.id);
  if (error) return fallar("No pudimos guardar el negocio. Probá de nuevo.", "negocio");
  listo("Guardamos los datos del negocio.", "negocio");
}

export async function guardarDireccion(f: FormData) {
  const { supabase, negocio } = await requerirNegocio();
  const id = t(f, "id");
  if (!t(f, "direccion")) return fallar("Completá calle y número.", "direcciones");
  const datos = {
    nombre: t(f, "dir_nombre") || "Principal",
    direccion: t(f, "direccion"),
    barrio: t(f, "barrio") || null,
    horario_recepcion: t(f, "horario") || null,
  };
  const { error } = id
    ? await supabase.from("addresses").update(datos).eq("id", id).eq("business_id", negocio.id)
    : await supabase.from("addresses").insert({ ...datos, business_id: negocio.id });
  if (error) return fallar("No pudimos guardar la dirección. Probá de nuevo.", "direcciones");
  listo(id ? "Actualizamos la dirección." : "Agregamos la dirección.", "direcciones");
}

export async function guardarRubrosZonas(f: FormData) {
  const { supabase, negocio } = await requerirNegocio();
  if (negocio.tipo !== "proveedor") redirect("/cuenta");
  const rubros = f.getAll("rubros").map((r) => ({ business_id: negocio.id, category_id: Number(r) }));
  const zonas = f.getAll("zonas").map((b) => ({ business_id: negocio.id, barrio: String(b) }));
  const [a, b] = await Promise.all([
    supabase.from("business_categories").delete().eq("business_id", negocio.id),
    supabase.from("coverage_zones").delete().eq("business_id", negocio.id),
  ]);
  if (a.error || b.error) return fallar("No pudimos guardar rubros y barrios. Probá de nuevo.", "venta");
  if (rubros.length) await supabase.from("business_categories").insert(rubros);
  if (zonas.length) await supabase.from("coverage_zones").insert(zonas);
  listo("Guardamos tus rubros y barrios.", "venta");
}
