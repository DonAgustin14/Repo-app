import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Negocio = {
  id: string;
  razon_social: string;
  nombre_fantasia: string | null;
  tipo: "demandante" | "proveedor";
  cuit_verificado: boolean;
};

// Usuario y negocio actuales. Si falta el negocio, manda al alta.
export async function requerirNegocio() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/ingresar");
  const { data: negocio } = await supabase
    .from("businesses")
    .select("id, razon_social, nombre_fantasia, tipo, cuit_verificado")
    .eq("owner_id", user.id)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (!negocio) redirect("/alta");
  return { supabase, user, negocio: negocio as Negocio };
}
