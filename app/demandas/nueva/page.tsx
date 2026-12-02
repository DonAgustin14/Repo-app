import { redirect } from "next/navigation";
import { requerirNegocio } from "@/lib/sesion";
import { Encabezado, Pagina, Aviso } from "@/components/Encabezado";
import { Chips } from "@/components/Chips";
import { Enviar } from "@/components/Enviar";
import { CIERRES, FACTURAS, FRECUENCIAS, PAGOS, UNIDADES } from "@/lib/datos";
import { publicarDemanda } from "./actions";

export default async function NuevaDemanda({ searchParams }: { searchParams: { error?: string } }) {
  const { supabase, negocio } = await requerirNegocio();
  if (negocio.tipo !== "demandante") redirect("/inicio");
  const [{ data: rubros }, { data: dirs }] = await Promise.all([
    supabase.from("categories").select("id, nombre").order("nombre"),
    supabase.from("addresses").select("id, nombre, direccion, barrio").eq("business_id", negocio.id),
  ]);
  const manana = new Date(Date.now() + 864e5).toISOString().slice(0, 10);

  return (
    <>
      <Encabezado titulo="Nueva demanda" volver="/inicio" />
      <Pagina>
        {searchParams.error && <Aviso>{searchParams.error}</Aviso>}
        {!dirs?.length && <Aviso>Para publicar necesitás una dirección de entrega. Cargala en el alta del negocio.</Aviso>}

        <form action={publicarDemanda} className="flex flex-col gap-7">
          <section className="flex flex-col gap-4">
            <h2 className="seccion">Qué necesitás</h2>
            <div>
              <label className="etiqueta" htmlFor="category_id">Rubro</label>
              <select id="category_id" name="category_id" required className="campo">{rubros?.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}</select>
            </div>
            <div><label className="etiqueta" htmlFor="producto">Producto o servicio</label><input id="producto" name="producto" required className="campo" placeholder="Muzzarella en horma" /></div>
            <div><label className="etiqueta" htmlFor="especificaciones">Especificaciones (opcional)</label><textarea id="especificaciones" name="especificaciones" rows={3} className="campo py-3" placeholder="Horma de 5 kg, buena fundición para pizza." /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="etiqueta" htmlFor="cantidad">Cantidad</label><input id="cantidad" name="cantidad" type="number" min="0.01" step="0.01" required inputMode="decimal" className="campo num" placeholder="40" /></div>
              <div><label className="etiqueta" htmlFor="unidad">Unidad</label><select id="unidad" name="unidad" className="campo">{UNIDADES.map((u) => <option key={u}>{u}</option>)}</select></div>
            </div>
            <div><span className="etiqueta">Frecuencia</span><Chips name="frecuencia" defecto="unica" opciones={FRECUENCIAS.map((x) => ({ v: x.v, t: x.t }))} /></div>
          </section>

          <section className="flex flex-col gap-4">
            <h2 className="seccion">Entrega</h2>
            <div>
              <label className="etiqueta" htmlFor="address_id">Dirección</label>
              <select id="address_id" name="address_id" required className="campo">
                {dirs?.map((d) => <option key={d.id} value={d.id}>{d.nombre} · {d.direccion}{d.barrio ? ` (${d.barrio})` : ""}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="etiqueta" htmlFor="entregar_antes">Entregar antes del</label><input id="entregar_antes" name="entregar_antes" type="date" min={manana} required className="campo" /></div>
              <div><label className="etiqueta" htmlFor="franja">Recepción</label><input id="franja" name="franja" className="campo" placeholder="8 a 11 h" /></div>
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <h2 className="seccion">Pago y factura</h2>
            <div><span className="etiqueta">Condición de pago preferida</span><Chips name="pago" defecto="15 días" opciones={PAGOS.map((p) => ({ v: p, t: p }))} /></div>
            <div><span className="etiqueta">Factura</span><Chips name="factura" defecto="A" opciones={FACTURAS} /></div>
            <div>
              <label className="etiqueta" htmlFor="presupuesto">Presupuesto de referencia por unidad (opcional)</label>
              <input id="presupuesto" name="presupuesto" type="number" min="0" step="0.01" inputMode="decimal" className="campo num" placeholder="$ por unidad" />
              <p className="ayuda">Los proveedores no ven este monto.</p>
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <h2 className="seccion">Recepción de ofertas</h2>
            <div><span className="etiqueta">Cerrar en</span><Chips name="cierre" defecto="48" opciones={CIERRES.map((h) => ({ v: String(h), t: `${h} h` }))} /></div>
          </section>

          <div className="flex flex-col gap-2.5 border-t border-arena pt-5">
            <p className="text-[13px] text-piedra">Vamos a avisar a los proveedores del rubro que entregan en tu barrio.</p>
            <Enviar clase="btn-acento">Publicar demanda</Enviar>
          </div>
        </form>
      </Pagina>
    </>
  );
}
