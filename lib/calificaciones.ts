import type { SupabaseClient } from "@supabase/supabase-js";

// Calificaciones que recibió el negocio y ya son visibles
// (las dos partes calificaron, o pasaron 7 días).
export async function calificacionesRecibidas(supabase: SupabaseClient, negocioId: string) {
  const hace7 = new Date(Date.now() - 7 * 864e5).toISOString();
  const { data } = await supabase
    .from("reviews")
    .select("id, order_id, autor_business_id, puntajes, promedio, comentario, created_at, visto_destino")
    .eq("destino_business_id", negocioId)
    .or(`publicada.eq.true,created_at.lt.${hace7}`)
    .order("created_at", { ascending: false });
  return (data ?? []) as {
    id: string; order_id: string; autor_business_id: string; puntajes: Record<string, number>;
    promedio: number; comentario: string | null; created_at: string; visto_destino: boolean;
  }[];
}
