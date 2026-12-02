import { notFound } from "next/navigation";
import { requerirNegocio } from "@/lib/sesion";
import { Encabezado, Pagina, Aviso } from "@/components/Encabezado";
import { Enviar } from "@/components/Enviar";
import { fecha, pesos } from "@/lib/datos";
import { linkWhatsApp } from "@/lib/avisos";
import { enviarMensaje, marcarRecibido } from "./actions";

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

  const [{ data: partes }, { data: mensajes }] = await Promise.all([
    supabase.rpc("contacto_pedido", { p_order: o.id }),
    supabase.from("messages").select("id, autor_id, texto, created_at").eq("order_id", o.id).order("created_at"),
  ]);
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
        {searchParams.recibido && <Aviso tipo="ok">Marcaste el pedido como recibido.</Aviso>}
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
