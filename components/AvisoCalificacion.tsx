import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { calificacionesRecibidas } from "@/lib/calificaciones";
import { Estrellas } from "./Estrellas";

// Aviso en el inicio cuando te calificaron y todavía no lo viste.
export async function AvisoCalificacion({ supabase, negocioId }: { supabase: SupabaseClient; negocioId: string }) {
  const nuevas = (await calificacionesRecibidas(supabase, negocioId)).filter((r) => !r.visto_destino);
  if (!nuevas.length) return null;
  const ultima = nuevas[0];
  const { data: autor } = await supabase.from("businesses").select("razon_social, nombre_fantasia").eq("id", ultima.autor_business_id).maybeSingle();
  const quien = autor?.nombre_fantasia || autor?.razon_social || "Un negocio";
  return (
    <Link href="/cuenta#reputacion" className="flex flex-col gap-2 rounded-md border border-azafran/40 bg-ofertabg p-4 text-carbon no-underline">
      <span className="text-xs font-bold uppercase tracking-wide text-ofertatx">{nuevas.length > 1 ? `${nuevas.length} calificaciones nuevas` : "Calificación nueva"}</span>
      <span className="text-[17px] font-bold">
        {quien} te calificó con <span className="num">{Number(ultima.promedio).toFixed(1)}</span>
      </span>
      <Estrellas valor={Number(ultima.promedio)} />
      <span className="text-sm font-bold text-despensa underline">Ver tu reputación</span>
    </Link>
  );
}
