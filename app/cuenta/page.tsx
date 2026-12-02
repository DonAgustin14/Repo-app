import { requerirNegocio } from "@/lib/sesion";
import { Encabezado, Pagina, Aviso } from "@/components/Encabezado";
import { Chips } from "@/components/Chips";
import { Enviar } from "@/components/Enviar";
import { Salir } from "@/components/Pie";
import { Estrellas } from "@/components/Estrellas";
import { BARRIOS_CABA, fecha } from "@/lib/datos";
import { ETIQUETAS } from "@/lib/criterios";
import { calificacionesRecibidas } from "@/lib/calificaciones";
import { guardarDireccion, guardarNegocio, guardarPerfil, guardarRubrosZonas } from "./actions";

const IVA = ["Responsable inscripto", "Monotributo", "Exento"];

export default async function Cuenta({ searchParams }: { searchParams: { ok?: string; error?: string } }) {
  const { supabase, user, negocio } = await requerirNegocio();
  const esProveedor = negocio.tipo === "proveedor";

  const [{ data: perfil }, { data: neg }, { data: dirs }, { data: rubros }, { data: misRubros }, { data: zonas }, recibidas] = await Promise.all([
    supabase.from("profiles").select("nombre, telefono").eq("id", user.id).maybeSingle(),
    supabase.from("businesses").select("razon_social, nombre_fantasia, cuit, condicion_iva, descripcion, pedido_minimo, cuit_verificado").eq("id", negocio.id).maybeSingle(),
    supabase.from("addresses").select("id, nombre, direccion, barrio, horario_recepcion").eq("business_id", negocio.id),
    supabase.from("categories").select("id, nombre").is("parent_id", null).order("nombre"),
    supabase.from("business_categories").select("category_id").eq("business_id", negocio.id),
    supabase.from("coverage_zones").select("barrio").eq("business_id", negocio.id),
    calificacionesRecibidas(supabase, negocio.id),
  ]);

  // Reputación: promedio general y por criterio
  const general = recibidas.length ? recibidas.reduce((a, r) => a + Number(r.promedio), 0) / recibidas.length : 0;
  const porCriterio = new Map<string, number[]>();
  for (const r of recibidas) for (const [k, v] of Object.entries(r.puntajes ?? {})) porCriterio.set(k, [...(porCriterio.get(k) ?? []), Number(v)]);
  const autores = new Set(recibidas.map((r) => r.autor_business_id));
  const { data: nombres } = autores.size
    ? await supabase.from("businesses").select("id, razon_social, nombre_fantasia").in("id", Array.from(autores))
    : { data: [] as { id: string; razon_social: string; nombre_fantasia: string | null }[] };
  const nombreDe = new Map((nombres ?? []).map((n) => [n.id, n.nombre_fantasia || n.razon_social]));
  const nuevas = new Set(recibidas.filter((r) => !r.visto_destino).map((r) => r.id));

  // Al entrar acá, las calificaciones nuevas quedan vistas
  if (nuevas.size) await supabase.from("reviews").update({ visto_destino: true }).in("id", Array.from(nuevas));

  return (
    <>
      <Encabezado titulo="Mi cuenta" sub={user.email ?? undefined} volver="/inicio" />
      <Pagina>
        {searchParams.ok && <Aviso tipo="ok">{searchParams.ok}</Aviso>}
        {searchParams.error && <Aviso>{searchParams.error}</Aviso>}

        <section id="reputacion" className="flex scroll-mt-20 flex-col gap-3">
          <h2 className="seccion">Tu reputación</h2>
          {!recibidas.length ? (
            <p className="tarjeta text-[15px] text-piedra">
              Todavía no tenés calificaciones. Aparecen acá cuando las dos partes de un pedido califican, o a los 7 días.
            </p>
          ) : (
            <>
              <div className="tarjeta flex items-center gap-4">
                <span className="num text-[40px] font-semibold leading-none">{general.toFixed(1)}</span>
                <div className="flex flex-col gap-1">
                  <Estrellas valor={general} size={20} />
                  <span className="text-sm text-piedra">{recibidas.length} {recibidas.length === 1 ? "calificación" : "calificaciones"}</span>
                </div>
              </div>
              <div className="tarjeta flex flex-col gap-2">
                {Array.from(porCriterio.entries()).map(([k, vs]) => {
                  const p = vs.reduce((a, b) => a + b, 0) / vs.length;
                  return (
                    <div key={k} className="flex items-center justify-between gap-3 text-sm">
                      <span>{ETIQUETAS[k] ?? k}</span>
                      <span className="flex items-center gap-2"><Estrellas valor={p} size={14} /><span className="num w-7 text-right">{p.toFixed(1)}</span></span>
                    </div>
                  );
                })}
              </div>
              <ul className="flex flex-col gap-2">
                {recibidas.map((r) => (
                  <li key={r.id} className={`tarjeta flex flex-col gap-1 ${nuevas.has(r.id) ? "border-azafran" : ""}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{nombreDe.get(r.autor_business_id) ?? "Un negocio"}</span>
                      {nuevas.has(r.id) && <span className="sello bg-ofertabg text-ofertatx">Nueva</span>}
                    </div>
                    <span className="flex items-center gap-2"><Estrellas valor={Number(r.promedio)} size={16} /><span className="num text-sm">{Number(r.promedio).toFixed(1)}</span></span>
                    {r.comentario && <p className="text-[15px]">“{r.comentario}”</p>}
                    <span className="text-xs text-piedra">{fecha(r.created_at)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <form id="perfil" action={guardarPerfil} className="flex scroll-mt-20 flex-col gap-4">
          <h2 className="seccion">Tus datos</h2>
          <div><label className="etiqueta" htmlFor="nombre">Nombre y apellido</label><input id="nombre" name="nombre" required defaultValue={perfil?.nombre ?? ""} className="campo" autoComplete="name" /></div>
          <div><label className="etiqueta" htmlFor="telefono">Teléfono</label><input id="telefono" name="telefono" type="tel" defaultValue={perfil?.telefono ?? ""} className="campo" autoComplete="tel" placeholder="11 5555 5555" /></div>
          <div><span className="etiqueta">Correo</span><p className="campo flex items-center bg-harina text-piedra">{user.email}</p><p className="ayuda mt-1">Es el correo con el que ingresás. No se puede cambiar desde acá.</p></div>
          <Enviar clase="btn-borde">Guardar mis datos</Enviar>
        </form>

        <form id="negocio" action={guardarNegocio} className="flex scroll-mt-20 flex-col gap-4">
          <h2 className="seccion">Datos del negocio</h2>
          <div><label className="etiqueta" htmlFor="razon_social">Razón social</label><input id="razon_social" name="razon_social" required defaultValue={neg?.razon_social ?? ""} className="campo" /></div>
          <div><label className="etiqueta" htmlFor="nombre_fantasia">Nombre comercial</label><input id="nombre_fantasia" name="nombre_fantasia" defaultValue={neg?.nombre_fantasia ?? ""} className="campo" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="etiqueta" htmlFor="cuit">CUIT</label><input id="cuit" name="cuit" inputMode="numeric" defaultValue={neg?.cuit ?? ""} className="campo num" placeholder="30-12345678-9" /></div>
            <div>
              <label className="etiqueta" htmlFor="condicion_iva">Condición IVA</label>
              <select id="condicion_iva" name="condicion_iva" defaultValue={neg?.condicion_iva ?? IVA[0]} className="campo">{IVA.map((o) => <option key={o}>{o}</option>)}</select>
            </div>
          </div>
          {neg?.cuit_verificado && <span className="sello w-fit bg-menta text-despensa">CUIT verificado</span>}
          <div><label className="etiqueta" htmlFor="descripcion">Descripción</label><textarea id="descripcion" name="descripcion" rows={3} defaultValue={neg?.descripcion ?? ""} className="campo h-auto py-3" placeholder={esProveedor ? "Qué vendés, marcas, cómo trabajás." : "Qué tipo de cocina tenés, volumen, cómo recibís."} /></div>
          {esProveedor && (
            <div><label className="etiqueta" htmlFor="pedido_minimo">Pedido mínimo en pesos</label><input id="pedido_minimo" name="pedido_minimo" type="number" min="0" step="1" defaultValue={neg?.pedido_minimo ?? ""} className="campo num" /></div>
          )}
          <Enviar clase="btn-borde">Guardar negocio</Enviar>
        </form>

        <section id="direcciones" className="flex scroll-mt-20 flex-col gap-4">
          <h2 className="seccion">{esProveedor ? "Depósito o local" : "Direcciones de entrega"}</h2>
          {(dirs ?? []).map((d) => <FormDireccion key={d.id} d={d} />)}
          <details className="tarjeta">
            <summary className="min-h-[44px] cursor-pointer py-2 font-bold text-despensa">Agregar dirección</summary>
            <div className="pt-3"><FormDireccion /></div>
          </details>
        </section>

        {esProveedor && (
          <form id="venta" action={guardarRubrosZonas} className="flex scroll-mt-20 flex-col gap-4">
            <h2 className="seccion">Qué vendés y dónde</h2>
            <div>
              <span className="etiqueta">Rubros</span>
              <Chips name="rubros" multiple defecto={(misRubros ?? []).map((r) => String(r.category_id))} opciones={(rubros ?? []).map((r) => ({ v: String(r.id), t: r.nombre }))} />
            </div>
            <div>
              <span className="etiqueta">Barrios donde entregás</span>
              <div className="max-h-64 overflow-y-auto rounded-sm border border-arena bg-white p-3">
                <Chips name="zonas" multiple defecto={(zonas ?? []).map((z) => z.barrio)} opciones={BARRIOS_CABA.map((b) => ({ v: b, t: b }))} />
              </div>
            </div>
            <Enviar clase="btn-borde">Guardar rubros y barrios</Enviar>
          </form>
        )}

        <Salir />
      </Pagina>
    </>
  );
}

function FormDireccion({ d }: { d?: { id: string; nombre: string; direccion: string; barrio: string | null; horario_recepcion: string | null } }) {
  const p = d?.id ?? "nueva";
  return (
    <form action={guardarDireccion} className={`flex flex-col gap-3 ${d ? "tarjeta" : ""}`}>
      {d && <input type="hidden" name="id" value={d.id} />}
      <div><label className="etiqueta" htmlFor={`n-${p}`}>Nombre</label><input id={`n-${p}`} name="dir_nombre" defaultValue={d?.nombre ?? ""} className="campo" placeholder="Sucursal Palermo" /></div>
      <div><label className="etiqueta" htmlFor={`d-${p}`}>Calle y número</label><input id={`d-${p}`} name="direccion" required defaultValue={d?.direccion ?? ""} className="campo" /></div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="etiqueta" htmlFor={`b-${p}`}>Barrio</label>
          <select id={`b-${p}`} name="barrio" defaultValue={d?.barrio ?? ""} className="campo"><option value="">Elegí</option>{BARRIOS_CABA.map((b) => <option key={b}>{b}</option>)}</select>
        </div>
        <div><label className="etiqueta" htmlFor={`h-${p}`}>Horario de recepción</label><input id={`h-${p}`} name="horario" defaultValue={d?.horario_recepcion ?? ""} className="campo" placeholder="8 a 11 h" /></div>
      </div>
      <Enviar clase="btn-borde">{d ? "Guardar dirección" : "Agregar dirección"}</Enviar>
    </form>
  );
}
