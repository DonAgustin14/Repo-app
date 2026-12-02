"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const t = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function crearNegocio(f: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/ingresar");

  const tipo = t(f, "tipo") === "proveedor" ? "proveedor" : "demandante";
  const cuit = t(f, "cuit").replace(/\D/g, "");
  const fallar = (m: string) => redirect(`/alta?error=${encodeURIComponent(m)}`);

  if (!t(f, "nombre") || !t(f, "razon_social")) fallar("Completá tu nombre y la razón social.");
  if (cuit && cuit.length !== 11) fallar("El CUIT tiene que tener 11 números.");

  const { error: e1 } = await supabase.from("profiles").upsert({
    id: user.id,
    nombre: t(f, "nombre"),
    telefono: t(f, "telefono") || null,
    email: user.email ?? null,
    roles: [tipo],
  });
  if (e1) fallar("No pudimos guardar tu perfil. Probá de nuevo.");

  const { data: negocio, error: e2 } = await supabase
    .from("businesses")
    .insert({
      owner_id: user.id,
      tipo,
      razon_social: t(f, "razon_social"),
      nombre_fantasia: t(f, "nombre_fantasia") || null,
      cuit: cuit || null,
      condicion_iva: t(f, "condicion_iva") || null,
      pedido_minimo: tipo === "proveedor" && t(f, "pedido_minimo") ? Number(t(f, "pedido_minimo")) : null,
    })
    .select("id")
    .single();
  if (e2 || !negocio) return fallar("No pudimos crear el negocio. Probá de nuevo.");

  if (t(f, "direccion")) {
    await supabase.from("addresses").insert({
      business_id: negocio.id,
      nombre: t(f, "dir_nombre") || "Principal",
      direccion: t(f, "direccion"),
      barrio: t(f, "barrio") || null,
      horario_recepcion: t(f, "horario") || null,
    });
  }

  if (tipo === "proveedor") {
    const rubros = f.getAll("rubros").map((r) => ({ business_id: negocio.id, category_id: Number(r) }));
    const zonas = f.getAll("zonas").map((b) => ({ business_id: negocio.id, barrio: String(b) }));
    if (rubros.length) await supabase.from("business_categories").insert(rubros);
    if (zonas.length) await supabase.from("coverage_zones").insert(zonas);
  }

  redirect("/inicio");
}
