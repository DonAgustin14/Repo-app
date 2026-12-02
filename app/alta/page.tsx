import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Encabezado, Pagina, Aviso } from "@/components/Encabezado";
import { Chips } from "@/components/Chips";
import { Enviar } from "@/components/Enviar";
import { BARRIOS_CABA } from "@/lib/datos";
import { crearNegocio } from "./actions";

export default async function Alta({ searchParams }: { searchParams: { error?: string } }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/ingresar");
  const { data: ya } = await supabase.from("businesses").select("id").eq("owner_id", user.id).limit(1);
  if (ya?.length) redirect("/inicio");
  const { data: rubros } = await supabase.from("categories").select("id, nombre").is("parent_id", null).order("nombre");

  return (
    <>
      <Encabezado titulo="Alta de tu negocio" />
      <Pagina>
        <p className="text-[15px] text-piedra">Completá estos datos una sola vez. Los vas a poder cambiar después.</p>
        {searchParams.error && <Aviso>{searchParams.error}</Aviso>}

        <form action={crearNegocio} className="flex flex-col gap-7">
          <section className="flex flex-col gap-4">
            <h2 className="seccion">Qué vas a hacer en repo.</h2>
            <Chips name="tipo" defecto="demandante" opciones={[{ v: "demandante", t: "Comprar insumos" }, { v: "proveedor", t: "Vender insumos" }]} />
          </section>

          <section className="flex flex-col gap-4">
            <h2 className="seccion">Tus datos</h2>
            <div><label className="etiqueta" htmlFor="nombre">Nombre y apellido</label><input id="nombre" name="nombre" required className="campo" autoComplete="name" /></div>
            <div><label className="etiqueta" htmlFor="telefono">Teléfono (opcional)</label><input id="telefono" name="telefono" type="tel" className="campo" autoComplete="tel" placeholder="11 5555 5555" /></div>
          </section>

          <section className="flex flex-col gap-4">
            <h2 className="seccion">Datos del negocio</h2>
            <div><label className="etiqueta" htmlFor="razon_social">Razón social</label><input id="razon_social" name="razon_social" required className="campo" /></div>
            <div><label className="etiqueta" htmlFor="nombre_fantasia">Nombre comercial (opcional)</label><input id="nombre_fantasia" name="nombre_fantasia" className="campo" placeholder="La Esquina Bistró" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="etiqueta" htmlFor="cuit">CUIT</label><input id="cuit" name="cuit" inputMode="numeric" className="campo num" placeholder="30-12345678-9" /></div>
              <div>
                <label className="etiqueta" htmlFor="condicion_iva">Condición IVA</label>
                <select id="condicion_iva" name="condicion_iva" className="campo">
                  <option>Responsable inscripto</option><option>Monotributo</option><option>Exento</option>
                </select>
              </div>
            </div>
            <p className="ayuda -mt-2">Con el CUIT validado ganás el sello Verificado.</p>
          </section>

          <section className="flex flex-col gap-4">
            <h2 className="seccion">Dirección de entrega o depósito</h2>
            <div><label className="etiqueta" htmlFor="dir_nombre">Nombre de la dirección</label><input id="dir_nombre" name="dir_nombre" className="campo" placeholder="Sucursal Palermo" /></div>
            <div><label className="etiqueta" htmlFor="direccion">Calle y número</label><input id="direccion" name="direccion" className="campo" autoComplete="street-address" placeholder="Gorriti 4800" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="etiqueta" htmlFor="barrio">Barrio</label>
                <select id="barrio" name="barrio" className="campo"><option value="">Elegí</option>{BARRIOS_CABA.map((b) => <option key={b}>{b}</option>)}</select>
              </div>
              <div><label className="etiqueta" htmlFor="horario">Horario de recepción</label><input id="horario" name="horario" className="campo" placeholder="8 a 11 h" /></div>
            </div>
            <p className="ayuda -mt-2">Si vas a comprar, la necesitás para publicar demandas.</p>
          </section>

          <section className="flex flex-col gap-4">
            <h2 className="seccion">Solo si vendés</h2>
            <div>
              <span className="etiqueta">Rubros que vendés</span>
              <Chips name="rubros" multiple opciones={(rubros ?? []).map((r) => ({ v: String(r.id), t: r.nombre }))} />
            </div>
            <div>
              <span className="etiqueta">Barrios donde entregás</span>
              <div className="max-h-64 overflow-y-auto rounded-sm border border-arena bg-white p-3">
                <Chips name="zonas" multiple opciones={BARRIOS_CABA.map((b) => ({ v: b, t: b }))} />
              </div>
            </div>
            <div><label className="etiqueta" htmlFor="pedido_minimo">Pedido mínimo en pesos (opcional)</label><input id="pedido_minimo" name="pedido_minimo" type="number" min="0" step="1" className="campo num" placeholder="150000" /></div>
          </section>

          <Enviar>Crear mi cuenta de negocio</Enviar>
        </form>
      </Pagina>
    </>
  );
}
