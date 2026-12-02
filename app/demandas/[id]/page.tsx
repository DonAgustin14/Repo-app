import Link from "next/link";
import { notFound } from "next/navigation";
import { requerirNegocio } from "@/lib/sesion";
import { Encabezado, Pagina, Aviso } from "@/components/Encabezado";
import { Chips } from "@/components/Chips";
import { Enviar } from "@/components/Enviar";
import { FACTURAS, PAGOS, faltan, fecha, pesos } from "@/lib/datos";
import { aceptarOferta, enviarOferta } from "./actions";

type Props = { params: { id: string }; searchParams: Record<string, string | undefined> };

const FACT: Record<string, string> = { A: "A", B: "B", C: "C", sin_factura: "Sin factura" };

export default async function Demanda({ params, searchParams }: Props) {
  const { supabase, negocio } = await requerirNegocio();
  return negocio.tipo === "demandante"
    ? <Comparar id={params.id} sp={searchParams} supabase={supabase} negocioId={negocio.id} />
    : <Ofertar id={params.id} sp={searchParams} supabase={supabase} negocioId={negocio.id} />;
}

type Sb = Awaited<ReturnType<typeof requerirNegocio>>["supabase"];

// ============ Demandante: comparar y aceptar ============
async function Comparar({ id, sp, supabase, negocioId }: { id: string; sp: Props["searchParams"]; supabase: Sb; negocioId: string }) {
  const { data: d } = await supabase.from("demands").select("*").eq("id", id).eq("business_id", negocioId).maybeSingle();
  if (!d) notFound();
  const { data: ofertas } = await supabase
    .from("offers")
    .select("*, businesses(razon_social, nombre_fantasia, cuit_verificado)")
    .eq("demand_id", id);
  const ids = (ofertas ?? []).map((o) => o.business_id);
  const { data: rep } = ids.length ? await supabase.from("reputacion").select("*").in("business_id", ids) : { data: [] };
  const repMap = new Map((rep ?? []).map((r) => [r.business_id, r]));

  const orden = sp.orden ?? "precio";
  const lista = [...(ofertas ?? [])].sort((a, b) => {
    if (orden === "calificacion") return (repMap.get(b.business_id)?.promedio ?? 0) - (repMap.get(a.business_id)?.promedio ?? 0);
    if (orden === "plazo") return String(a.plazo_entrega).localeCompare(String(b.plazo_entrega), "es", { numeric: true });
    return a.precio_total_final - b.precio_total_final;
  });
  const minPrecio = Math.min(...lista.map((o) => Number(o.precio_total_final)));
  const adjudicada = d.estado === "adjudicada";
  const tab = (v: string, t: string) => (
    <Link href={`?orden=${v}`} className={`chip no-underline ${orden === v ? "border-despensa bg-despensa font-bold text-white" : ""}`}>{t}</Link>
  );

  return (
    <>
      <Encabezado titulo={d.producto} volver="/inicio" sub={`${Number(d.cantidad)} ${d.unidad} · ${lista.length} ${lista.length === 1 ? "oferta" : "ofertas"} · ${faltan(d.cierre_ofertas)}`} />
      <Pagina>
        {sp.publicada && <Aviso tipo="ok">Publicaste la demanda. Avisamos a los proveedores del rubro que entregan en tu barrio.</Aviso>}
        {sp.aceptada && <Aviso tipo="ok">Aceptaste la oferta. Las demás quedaron cerradas y el proveedor ya fue avisado.</Aviso>}
        {sp.error && <Aviso>{sp.error}</Aviso>}

        {!lista.length ? (
          <p className="tarjeta text-[15px] text-piedra">Todavía no llegaron ofertas. Te avisamos apenas entre la primera.</p>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-2">{tab("precio", "Menor precio")}{tab("plazo", "Menor plazo")}{tab("calificacion", "Mejor calificación")}</div>
              <p className="text-xs text-piedra">Precios finales con envío e IVA incluidos.</p>
            </div>
            {lista.map((o) => {
              const b = o.businesses as { razon_social: string; nombre_fantasia: string | null; cuit_verificado: boolean } | null;
              const r = repMap.get(o.business_id);
              const mejor = Number(o.precio_total_final) === minPrecio;
              const parcial = Number(o.cantidad_cubre) < Number(d.cantidad);
              return (
                <article key={o.id} className={`tarjeta flex flex-col gap-3 ${o.estado === "aceptada" ? "border-2 border-exito" : mejor && !adjudicada ? "border-2 border-despensa" : ""}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col gap-1">
                      <h2 className="text-base font-bold">{b?.nombre_fantasia || b?.razon_social}</h2>
                      <span className="text-[13px] text-piedra">
                        {r ? `★ ${String(r.promedio).replace(".", ",")} · ${r.cantidad} pedidos` : "Sin calificaciones todavía"}
                        {b?.cuit_verificado && " · Verificado"}
                      </span>
                    </div>
                    {o.estado === "aceptada" ? <span className="sello bg-menta text-despensa">Aceptada</span>
                      : parcial ? <span className="sello bg-arena text-carbon">Cubre parcial</span>
                      : mejor ? <span className="sello bg-menta text-despensa">Mejor precio</span> : null}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="num text-2xl font-semibold">{pesos(o.precio_total_final)}</span>
                    <span className="num text-[13px] text-piedra">{pesos(o.precio_unitario)} / {d.unidad}</span>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                    <div><dt className="text-xs text-piedra">Entrega</dt><dd className="font-bold">{o.plazo_entrega}</dd></div>
                    <div><dt className="text-xs text-piedra">Pago</dt><dd className="font-bold">{o.condiciones_pago}</dd></div>
                    <div><dt className="text-xs text-piedra">Cubre</dt><dd className="num font-bold">{Number(o.cantidad_cubre)} de {Number(d.cantidad)} {d.unidad}</dd></div>
                    <div><dt className="text-xs text-piedra">Factura</dt><dd className="font-bold">{FACT[o.factura]}</dd></div>
                  </dl>
                  {o.producto_ofrecido && <p className="text-sm"><span className="text-piedra">Ofrece: </span>{o.producto_ofrecido}</p>}
                  {o.comentarios && <p className="rounded-sm bg-harina p-2.5 text-[13px]">{o.comentarios}</p>}
                  {!adjudicada && (
                    <form action={aceptarOferta.bind(null, id, o.id)}>
                      <Enviar>Aceptar esta oferta</Enviar>
                    </form>
                  )}
                </article>
              );
            })}
            {!adjudicada && <p className="text-[13px] text-piedra">Al aceptar una oferta, las demás se cierran y se avisa al proveedor para coordinar la entrega.</p>}
          </>
        )}
      </Pagina>
    </>
  );
}

// ============ Proveedor: ver demanda y ofertar ============
async function Ofertar({ id, sp, supabase, negocioId }: { id: string; sp: Props["searchParams"]; supabase: Sb; negocioId: string }) {
  const [{ data: d }, { data: mia }] = await Promise.all([
    supabase.from("demandas_abiertas").select("*").eq("id", id).maybeSingle(),
    supabase.from("offers").select("*").eq("demand_id", id).eq("business_id", negocioId).maybeSingle(),
  ]);
  if (!d && !mia) notFound();

  if (!d) {
    return (
      <>
        <Encabezado titulo="Tu oferta" volver="/inicio" />
        <Pagina>
          <p className="tarjeta text-[15px]">Esta demanda ya cerró. Tu oferta quedó en estado <strong>{mia!.estado === "aceptada" ? "aceptada" : mia!.estado === "rechazada" ? "no elegida" : mia!.estado}</strong>.</p>
        </Pagina>
      </>
    );
  }

  const [{ data: cat }, { data: cliente }, { data: rep }] = await Promise.all([
    supabase.from("categories").select("nombre").eq("id", d.category_id).maybeSingle(),
    supabase.from("businesses").select("razon_social, nombre_fantasia").eq("id", d.business_id).maybeSingle(),
    supabase.from("reputacion").select("*").eq("business_id", d.business_id).maybeSingle(),
  ]);

  return (
    <>
      <Encabezado titulo="Ofertar" volver="/inicio" sub={faltan(d.cierre_ofertas)} />
      <Pagina>
        {sp.enviada && <Aviso tipo="ok">Enviaste tu oferta. Te avisamos cuando el cliente decida.</Aviso>}
        {sp.error && <Aviso>{sp.error}</Aviso>}

        <section className="tarjeta flex flex-col gap-2.5">
          <p className="text-xs font-bold uppercase tracking-wide text-piedra">{cat?.nombre}</p>
          <h2 className="text-[22px] font-extrabold leading-tight">{d.producto}</h2>
          <p className="num text-[15px]">{Number(d.cantidad)} {d.unidad}{d.frecuencia !== "unica" ? ` · ${d.frecuencia}` : ""}</p>
          {d.especificaciones && <p className="text-sm">{d.especificaciones}</p>}
          <div className="border-y border-arena py-2.5">
            <p className="text-sm font-bold">{cliente?.nombre_fantasia || cliente?.razon_social}</p>
            <p className="text-[13px] text-piedra">{rep ? `★ ${String(rep.promedio).replace(".", ",")} como cliente · ${rep.cantidad} pedidos` : "Cliente nuevo en repo."}</p>
          </div>
          <dl className="flex flex-col text-sm">
            {[
              ["Entrega", `${d.barrio ?? "CABA"}, antes del ${fecha(d.entregar_antes)}`],
              ["Recepción", d.franja_recepcion ?? "A coordinar"],
              ["Pago preferido", d.pago_preferido],
              ["Factura", FACT[d.factura]],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 py-1.5"><dt className="text-piedra">{k}</dt><dd className="text-right">{v}</dd></div>
            ))}
          </dl>
        </section>

        {mia ? (
          <section className="tarjeta flex flex-col gap-2">
            <h2 className="seccion">Tu oferta</h2>
            <p className="num text-2xl font-semibold">{pesos(mia.precio_total_final)}</p>
            <p className="text-sm text-piedra"><span className="num">{pesos(mia.precio_unitario)} / {d.unidad}</span> · {mia.plazo_entrega} · {mia.condiciones_pago}</p>
          </section>
        ) : (
          <form action={enviarOferta.bind(null, id)} className="flex flex-col gap-5">
            <h2 className="seccion">Tu oferta</h2>
            <div><label className="etiqueta" htmlFor="producto_ofrecido">Producto que ofrecés</label><input id="producto_ofrecido" name="producto_ofrecido" required className="campo" placeholder="Muzzarella marca X, horma de 5 kg" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="etiqueta" htmlFor="precio_unitario">Precio por {d.unidad}</label><input id="precio_unitario" name="precio_unitario" type="number" min="0.01" step="0.01" required inputMode="decimal" className="campo num" placeholder="8400" /></div>
              <div><label className="etiqueta" htmlFor="costo_envio">Envío</label><input id="costo_envio" name="costo_envio" type="number" min="0" step="0.01" inputMode="decimal" className="campo num" placeholder="0 = sin cargo" /></div>
            </div>
            <div><span className="etiqueta">IVA</span><Chips name="iva" defecto="si" opciones={[{ v: "si", t: "Incluido" }, { v: "no", t: "No incluido" }]} /></div>
            <div>
              <span className="etiqueta">Cantidad que cubrís</span>
              <Chips name="cubre" defecto="total" opciones={[{ v: "total", t: `Total (${Number(d.cantidad)} ${d.unidad})` }, { v: "parcial", t: "Parcial" }]} />
              <label className="etiqueta mt-3" htmlFor="cantidad_cubre">Si es parcial, ¿cuánto?</label>
              <input id="cantidad_cubre" name="cantidad_cubre" type="number" min="0.01" step="0.01" max={Number(d.cantidad)} inputMode="decimal" className="campo num" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="etiqueta" htmlFor="plazo_entrega">Plazo de entrega</label><input id="plazo_entrega" name="plazo_entrega" required className="campo" placeholder="48 h" /></div>
              <div><label className="etiqueta" htmlFor="condiciones_pago">Pago</label><select id="condiciones_pago" name="condiciones_pago" className="campo">{PAGOS.map((p) => <option key={p}>{p}</option>)}</select></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="etiqueta" htmlFor="factura">Factura</label><select id="factura" name="factura" className="campo">{FACTURAS.map((x) => <option key={x.v} value={x.v}>{x.t}</option>)}</select></div>
              <div><label className="etiqueta" htmlFor="validez">Validez</label><select id="validez" name="validez" className="campo"><option value="24">24 h</option><option value="72">72 h</option><option value="168">7 días</option></select></div>
            </div>
            <div><label className="etiqueta" htmlFor="comentarios">Comentarios (opcional)</label><textarea id="comentarios" name="comentarios" rows={3} className="campo py-3" placeholder="Podemos sumar provolone con descuento." /></div>
            <div className="flex flex-col gap-2.5 border-t border-arena pt-5">
              <p className="text-[13px] text-piedra">El cliente ve tu precio final con IVA y envío, y tu calificación. Los otros proveedores no ven tu oferta.</p>
              <Enviar>Enviar oferta</Enviar>
            </div>
          </form>
        )}
      </Pagina>
    </>
  );
}
