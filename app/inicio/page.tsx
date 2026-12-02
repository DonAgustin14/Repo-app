import Link from "next/link";
import { requerirNegocio } from "@/lib/sesion";
import { Encabezado, Pagina } from "@/components/Encabezado";
import { Salir } from "@/components/Pie";
import { PedidosEnCurso } from "@/components/Pedidos";
import { AvisoCalificacion } from "@/components/AvisoCalificacion";
import { faltan, fecha, pesos } from "@/lib/datos";

const ESTADOS: Record<string, string> = {
  borrador: "Borrador", abierta: "Abierta", en_evaluacion: "En evaluación", adjudicada: "Adjudicada",
  entregada: "Entregada", calificada: "Calificada", vencida: "Vencida", cancelada: "Cancelada",
  enviada: "Enviada", contraoferta: "Contraoferta", aceptada: "Aceptada", rechazada: "No elegida", retirada: "Retirada",
};

export default async function Inicio() {
  const { supabase, negocio } = await requerirNegocio();
  const nombre = negocio.nombre_fantasia || negocio.razon_social;

  if (negocio.tipo === "demandante") {
    const { data: demandas } = await supabase
      .from("demands")
      .select("id, producto, cantidad, unidad, estado, cierre_ofertas, offers(count)")
      .eq("business_id", negocio.id)
      .order("created_at", { ascending: false });

    return (
      <>
        <Encabezado />
        <Pagina>
          <div className="flex flex-col gap-1">
            <p className="text-sm text-piedra">{nombre}</p>
            <h1 className="text-[28px] font-extrabold leading-tight">¿Qué necesitás reponer?</h1>
          </div>
          <Link href="/demandas/nueva" className="btn-acento no-underline">Publicar demanda</Link>
          <AvisoCalificacion supabase={supabase} negocioId={negocio.id} />
          <PedidosEnCurso supabase={supabase} negocioId={negocio.id} />

          <section className="flex flex-col gap-3">
            <h2 className="seccion">Tus demandas</h2>
            {!demandas?.length && (
              <p className="tarjeta text-[15px] text-piedra">Todavía no publicaste demandas. Publicá lo que necesitás y recibí cotizaciones de proveedores de tu zona.</p>
            )}
            {demandas?.map((d) => {
              const n = (d.offers as unknown as { count: number }[])[0]?.count ?? 0;
              return (
                <Link key={d.id} href={`/demandas/${d.id}`} className="tarjeta flex items-center justify-between gap-3 text-carbon no-underline hover:border-despensa">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="truncate font-bold">{d.producto}</span>
                    <span className="text-sm text-piedra"><span className="num">{Number(d.cantidad)} {d.unidad}</span> · {ESTADOS[d.estado]} · {faltan(d.cierre_ofertas)}</span>
                  </div>
                  <span className={`sello shrink-0 ${n ? "bg-ofertabg text-ofertatx" : "bg-arena text-carbon"}`}>{n} {n === 1 ? "oferta" : "ofertas"}</span>
                </Link>
              );
            })}
          </section>
          <Salir />
        </Pagina>
      </>
    );
  }

  // Proveedor: demandas abiertas de sus rubros y barrios
  const [{ data: rubros }, { data: zonas }, { data: cats }, { data: mias }] = await Promise.all([
    supabase.from("business_categories").select("category_id").eq("business_id", negocio.id),
    supabase.from("coverage_zones").select("barrio").eq("business_id", negocio.id),
    supabase.from("categories").select("id, nombre"),
    supabase.from("offers").select("id, demand_id, estado, precio_total_final").eq("business_id", negocio.id).order("created_at", { ascending: false }),
  ]);
  const catIds = (rubros ?? []).map((r) => r.category_id);
  const barrios = (zonas ?? []).map((z) => z.barrio);
  let q = supabase.from("demandas_abiertas").select("*").order("cierre_ofertas");
  if (catIds.length) q = q.in("category_id", catIds);
  if (barrios.length) q = q.in("barrio", barrios);
  const { data: demandas } = await q;
  const nomCat = new Map((cats ?? []).map((c) => [c.id, c.nombre]));
  const ofertadas = new Set((mias ?? []).map((o) => o.demand_id));

  return (
    <>
      <Encabezado />
      <Pagina>
        <div className="flex flex-col gap-1">
          <p className="text-sm text-piedra">{nombre}</p>
          <h1 className="text-[28px] font-extrabold leading-tight">Demandas para vos</h1>
          <p className="text-sm text-piedra">
            {catIds.length || barrios.length ? "De tus rubros y los barrios donde entregás." : "Sumá rubros y barrios para ver solo lo que te sirve."}
          </p>
        </div>

        <AvisoCalificacion supabase={supabase} negocioId={negocio.id} />
          <PedidosEnCurso supabase={supabase} negocioId={negocio.id} />

        <section className="flex flex-col gap-3">
          {!demandas?.length && <p className="tarjeta text-[15px] text-piedra">No hay demandas abiertas para tus rubros y barrios en este momento. Te avisamos cuando entre una.</p>}
          {demandas?.map((d) => (
            <Link key={d.id} href={`/demandas/${d.id}`} className="tarjeta flex flex-col gap-1.5 text-carbon no-underline hover:border-despensa">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-piedra">{nomCat.get(d.category_id) ?? "Rubro"}</span>
                <span className="sello bg-ofertabg text-ofertatx">{faltan(d.cierre_ofertas)}</span>
              </div>
              <span className="text-[17px] font-bold">{d.producto}</span>
              <span className="text-sm text-piedra"><span className="num">{Number(d.cantidad)} {d.unidad}</span> · {d.barrio ?? "CABA"} · antes del {fecha(d.entregar_antes)}</span>
              {ofertadas.has(d.id) && <span className="sello w-fit bg-menta text-despensa">Ya ofertaste</span>}
            </Link>
          ))}
        </section>

        {!!mias?.length && (
          <section className="flex flex-col gap-3">
            <h2 className="seccion">Tus ofertas</h2>
            {mias.map((o) => (
              <div key={o.id} className="flex items-center justify-between border-b border-arena py-2 text-sm">
                <span className="num">{pesos(o.precio_total_final)}</span>
                <span className={o.estado === "aceptada" ? "font-bold text-exito" : "text-piedra"}>{ESTADOS[o.estado]}</span>
              </div>
            ))}
          </section>
        )}
        <Salir />
      </Pagina>
    </>
  );
}
