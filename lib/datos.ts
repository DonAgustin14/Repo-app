// Listas fijas del MVP. Lanzamiento en CABA: cobertura por barrio.
export const BARRIOS_CABA = [
  "Agronomía", "Almagro", "Balvanera", "Barracas", "Belgrano", "Boedo", "Caballito", "Chacarita",
  "Coghlan", "Colegiales", "Constitución", "Flores", "Floresta", "La Boca", "La Paternal", "Liniers",
  "Mataderos", "Monte Castro", "Montserrat", "Nueva Pompeya", "Núñez", "Palermo", "Parque Avellaneda",
  "Parque Chacabuco", "Parque Chas", "Parque Patricios", "Puerto Madero", "Recoleta", "Retiro",
  "Saavedra", "San Cristóbal", "San Nicolás", "San Telmo", "Vélez Sársfield", "Versalles",
  "Villa Crespo", "Villa del Parque", "Villa Devoto", "Villa General Mitre", "Villa Lugano",
  "Villa Luro", "Villa Ortúzar", "Villa Pueyrredón", "Villa Real", "Villa Riachuelo",
  "Villa Santa Rita", "Villa Soldati", "Villa Urquiza",
];

export const UNIDADES = ["kg", "g", "l", "u", "bolsa", "caja", "bulto", "horma", "docena"];
export const FRECUENCIAS = [
  { v: "unica", t: "Única" },
  { v: "semanal", t: "Semanal" },
  { v: "quincenal", t: "Quincenal" },
  { v: "mensual", t: "Mensual" },
];
export const PAGOS = ["Contado", "15 días", "30 días"];
export const FACTURAS = [
  { v: "A", t: "A" },
  { v: "B", t: "B" },
  { v: "C", t: "C" },
  { v: "sin_factura", t: "Sin factura" },
];
export const CIERRES = [24, 48, 72];

export function pesos(n: number | null | undefined) {
  if (n == null) return "—";
  return "$ " + Number(n).toLocaleString("es-AR", { maximumFractionDigits: 2 });
}

export function fecha(d: string) {
  return new Date(d + (d.length === 10 ? "T12:00:00" : "")).toLocaleDateString("es-AR", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
  });
}

export function faltan(iso: string) {
  const h = Math.round((new Date(iso).getTime() - Date.now()) / 36e5);
  if (h <= 0) return "Cerrada";
  return h >= 48 ? `Cierra en ${Math.round(h / 24)} días` : `Cierra en ${h} h`;
}
