import { notFound } from "next/navigation";
import { requerirNegocio } from "@/lib/sesion";
import { Encabezado, Pagina, Aviso } from "@/components/Encabezado";
import { Enviar } from "@/components/Enviar";
import { fecha, pesos } from "@/lib/datos";
import { linkWhatsApp } from "@/lib/avisos";
import { calificar, enviarMensaje, marcarRecibido } from "./actions";
import { Chips } from "@/components/Chips";
import { CRITERIOS_AL_CLIENTE, CRITERIOS_AL_PROVEEDOR, ETIQUETAS } from "@/lib/criterios";

type Detalle = {
  producto?: string; ofrecido?: string; cantidad?: number; unidad?: string; precio_unitario?: number;
  entregar_antes?: string; franja?: string; plazo?: string; pago?: string; factura?: string;
};
type Parte = { rol: string; negocio: string; contacto: string; telefono: string | null; email: string | null; direccion: string | null; barrio: string | null; horario: string | null };

const FACT: Record<string, string> = { A: "A", B: "B", C: "C", sin_factura: "Sin factura" };

export default async function Pedido({ params, searchParams }: { params: { id: string }; searchParams: Record<string, string | undefined> }) {
  const { supabase, negocio, user } = await requerirNegocio();
  const { data: o } = await supabase.from("orders").select("*").eq("id", params.id).maybeSingle();
  if (!o) notFound();

  const [{ data: partes }, { data: mensajes }, { data: resenas }] = await Promise.all([
    supabase.rpc("contacto_pedido", { p_order: o.id }),
    supabase.from("messages").select("id, autor_id, texto, created_at").eq("order_id", o.id).order("created_at"),
    supabase.from("reviews").select("autor_business_id, puntajes, promedio, comentario, publicada").eq("order_id", o.id),
  ]);
  const miResena = resenas?.find((r) => r.autor_business_id === negocio.id);
  const suResena = resenas?.find((r) => r.autor_business_id !== negocio.id);
  const soyComprador = o.comprador_id === negocio.id;
  const lista = (partes ?? []) as Parte[];
  const otra = lista.find((p) => p.rol === (soyComprador ? "proveedor" : "comprador"));
  const compra = lista.find((p) => p.rol === "comprador");
  const d = (o.detalle ?? {}) as Detalle;
  const entregado = o.estado === "entregado";
  const wa = linkWhatsApp(otra?.telefono, `Hola, te escribo por el pedido de ${d.producto ?? "insumos"} que acordamos en repo.`);

  return (
    <>
      <Encabezado titulo={d.producto ?? "Pedido"} volver="/inicio" sub={entregado ? "Recibido" : "En curso"} />
      <Pagina>
        {searchParams.nuevo && (
          <Aviso tipo="ok">
            Hay acuerdo. {soyComprador ? `Aceptaste la oferta de ${otra?.negocio ?? "el proveedor"}` : `${otra?.negocio ?? "El cliente"} aceptó tu oferta`}. Coordiná la entrega con los datos de abajo.
          </Aviso>
        )}
        {searchParams.recibido && <Aviso tipo="ok">Marcaste el pedido como recibido. Ya podés calificar al proveedor.</Aviso>}
        {searchParams.calificado && <Aviso tipo="ok">Guardamos tu calificación. Se publica cuando la otra parte también califique, o en 7 días.</Aviso>}
        {searchParams.error && <Aviso>{searchParams.error}</Aviso>}

        <section className="tarjeta flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="seccion">Lo acordado</h2>
            <span className={`sello ${entregado ? "bg-menta text-despensa" : "bg-ofertabg text-ofertatx"}`}>{entregado ? "Recibido" : "En curso"}</span>
          </div>
          <p className="num text-2xl font-semibold">{pesos(o.total)}</p>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
            <div><dt className="text-xs text-piedra">Cantidad</dt><dd className="num font-bold">{d.cantidad} {d.unidad}</dd></div>
            <div><dt className="text-xs text-piedra">Precio unitario</dt><dd className="num font-bold">{pesos(d.precio_unitario)}</dd></div>
            <div><dt className="text-xs text-piedra">Entrega</dt><dd className="font-bold">{d.plazo}{d.entregar_antes ? ` · antes del ${fecha(d.entregar_antes)}` : ""}</dd></div>
            <div><dt className="text-xs text-piedra">Pago</dt><dd className="font-bold">{d.pago}</dd></div>
            <div><dt className="text-xs text-piedra">Factura</dt><dd className="font-bold">{d.factura ? FACT[d.factura] : "—"}</dd></div>
            <div><dt className="text-xs text-piedra">Recepción</dt><dd className="font-bold">{d.franja ?? "A coordinar"}</dd></div>
          </dl>
          {d.ofrecido && <p className="text-sm"><span className="text-piedra">Producto: </span>{d.ofrecido}</p>}
          {compra?.direccion && (
            <p className="text-sm"><span className="text-piedra">Dirección de entrega: </span>{compra.direccion}{compra.barrio ? `, ${compra.barrio}` : ""}</p>
          )}
        </section>

        <section className="tarjeta flex flex-col gap-3">
          <h2 className="seccion">{soyComprador ? "Tu proveedor" : "Tu cliente"}</h2>
          {otra ? (
            <>
              <div>
                <p className="font-bold">{otra.negocio}</p>
                <p className="text-sm text-piedra">{otra.contacto}</p>
              </div>
              <div className="flex flex-col gap-2 text-sm">
                {otra.telefono && <a href={`tel:${otra.telefono}`} className="num">{otra.telefono}</a>}
                {otra.email && <a href={`mailto:${otra.email}`}>{otra.email}</a>}
              </div>
              {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-principal no-underline">Escribir por WhatsApp</a>}
            </>
          ) : (
            <p className="text-sm text-piedra">No pudimos cargar los datos de contacto.</p>
          )}
        </section>

        {entregado && (
          <section id="calificar" className="tarjeta flex flex-col gap-4">
            <h2 className="seccion">{soyComprador ? "Calificá al proveedor" : "Calificá al cliente"}</h2>
            {miResena ? (
              <div className="flex flex-col gap-1 text-sm">
                <p>Tu calificación: <span className="num font-bold">{String(miResena.promedio).replace(".", ",")} ★</span></p>
                {miResena.comentario && <p className="text-piedra">&ldquo;{miResena.comentario}&rdquo;</p>}
                {!miResena.publicada && <p className="ayuda">Se publica cuando la otra parte también califique, o en 7 días.</p>}
              </div>
            ) : (
              <form action={calificar.bind(null, o.id)} className="flex flex-col gap-4">
                {(soyComprador ? CRITERIOS_AL_PROVEEDOR : CRITERIOS_AL_CLIENTE).map((c) => (
                  <fieldset key={c.k}>
                    <legend className="etiqueta">{c.t}</legend>
                    <Chips name={c.k} opciones={[1, 2, 3, 4, 5].map((n) => ({ v: String(n), t: `${n} ★` }))} />
                  </fieldset>
                ))}
                <div>
                  <label className="etiqueta" htmlFor="comentario">Comentario (opcional)</label>
                  <textarea id="comentario" name="comentario" rows={3} className="campo py-3" placeholder="Llegó a horario y la mercadería en buen estado." />
                </div>
                <p className="text-[13px] text-piedra">La otra parte no ve tu calificación hasta que califique o pasen 7 días.</p>
                <Enviar>Enviar calificación</Enviar>
              </form>
            )}
            {suResena && (
              <div className="flex flex-col gap-1.5 border-t border-arena pt-3 text-sm">
                <p className="font-bold">{soyComprador ? "Cómo te calificó el proveedor" : "Cómo te calificó el cliente"}: <span className="num">{String(suResena.promedio).replace(".", ",")} ★</span></p>
                <ul className="flex flex-col gap-0.5 text-piedra">
                  {Object.entries(suResena.puntajes as Record<string, number>).map(([k, v]) => (
                    <li key={k} className="flex justify-between"><span>{ETIQUETAS[k] ?? k}</span><span className="num">{v}</span></li>
                  ))}
                </ul>
                {suResena.comentario && <p>&ldquo;{suResena.comentario}&rdquo;</p>}
              </div>
            )}
          </section>
        )}

        <section id="chat" className="flex flex-col gap-3">
          <h2 className="seccion">Mensajes del pedido</h2>
          {!mensajes?.length && <p className="text-sm text-piedra">Todavía no hay mensajes. Usá este chat para coordinar día y hora de entrega.</p>}
          <ul className="flex flex-col gap-2">
            {mensajes?.map((m) => {
              const mio = m.autor_id === user.id;
              return (
                <li key={m.id} className={`max-w-[85%] rounded-md px-3.5 py-2.5 text-[15px] ${mio ? "self-end bg-despensa text-white" : "self-start border border-arena bg-white"}`}>
                  <p>{m.texto}</p>
                  <p className={`mt-1 text-[11px] ${mio ? "text-[#C9D6CF]" : "text-piedra"}`}>
                    {new Date(m.created_at).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                  </p>
                </li>
              );
            })}
          </ul>
          <form action={enviarMensaje.bind(null, o.id)} className="flex gap-2">
            <label htmlFor="texto" className="sr-only">Mensaje</label>
            <input id="texto" name="texto" required className="campo" placeholder="Escribí un mensaje" autoComplete="off" />
            <div className="w-28 shrink-0"><Enviar>Enviar</Enviar></div>
          </form>
        </section>

        {soyComprador && !entregado && (
          <form action={marcarRecibido.bind(null, o.id)} className="flex flex-col gap-2 border-t border-arena pt-5">
            <p className="text-[13px] text-piedra">Cuando llegue la mercadería, confirmalo acá. Después los dos van a poder calificarse.</p>
            <Enviar clase="btn-borde">Marcar como recibido</Enviar>
          </form>
        )}
      </Pagina>
    </>
  );
}
