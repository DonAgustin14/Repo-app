import Link from "next/link";
import { pesos } from "@/lib/datos";
import type { requerirNegocio } from "@/lib/sesion";

type Sb = Awaited<ReturnType<typeof requerirNegocio>>["supabase"];

// Pedidos acordados: el aviso de "hay acuerdo" que ven las dos partes al entrar
export async function PedidosEnCurso({ supabase, negocioId }: { supabase: Sb; negocioId: string }) {
  const { data: pedidos } = await supabase
    .from("orders")
    .select("id, total, estado, detalle, comprador_id, created_at")
    .or(`comprador_id.eq.${negocioId},proveedor_id.eq.${negocioId}`)
    .in("estado", ["en_curso", "entregado"])
    .order("created_at", { ascending: false })
    .limit(30);
  const entregados = (pedidos ?? []).filter((p) => p.estado === "entregado").map((p) => p.id);
  const { data: mias } = entregados.length
    ? await supabase.from("reviews").select("order_id").eq("autor_business_id", negocioId).in("order_id", entregados)
    : { data: [] };
  const calificados = new Set((mias ?? []).map((r) => r.order_id));
  const lista = (pedidos ?? []).filter((p) => p.estado === "en_curso" || !calificados.has(p.id));
  if (!lista.length) return null;

  return (
    <section className="flex flex-col gap-3" aria-label="Pedidos">
      <h2 className="seccion">Tus pedidos</h2>
      {lista.map((p) => {
        const d = (p.detalle ?? {}) as { producto?: string; cantidad?: number; unidad?: string };
        const comprador = p.comprador_id === negocioId;
        return (
          <Link key={p.id} href={p.estado === "entregado" ? `/pedidos/${p.id}#calificar` : `/pedidos/${p.id}`} className="tarjeta flex items-center justify-between gap-3 border-2 border-despensa text-carbon no-underline">
            <div className="flex min-w-0 flex-col gap-1">
              {p.estado === "entregado"
                ? <span className="sello w-fit bg-ofertabg text-ofertatx">Falta calificar</span>
                : <span className="sello w-fit bg-menta text-despensa">{comprador ? "Pedido confirmado" : "Ganaste esta oferta"}</span>}
              <span className="truncate font-bold">{d.producto ?? "Pedido"}</span>
              <span className="num text-sm text-piedra">{d.cantidad} {d.unidad} · {pesos(p.total)}</span>
            </div>
            <span className="shrink-0 text-sm font-bold text-hoja">{p.estado === "entregado" ? "Calificar" : "Coordinar"}</span>
          </Link>
        );
      })}
    </section>
  );
}
