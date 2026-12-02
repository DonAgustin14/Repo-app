// Criterios de calificación según quién califica (de la especificación del MVP)
export const CRITERIOS_AL_PROVEEDOR = [
  { k: "calidad", t: "Calidad del producto" },
  { k: "plazo", t: "Cumplió el plazo" },
  { k: "precio", t: "Respetó el precio" },
  { k: "atencion", t: "Atención" },
];
export const CRITERIOS_AL_CLIENTE = [
  { k: "pago", t: "Pagó en tiempo y forma" },
  { k: "claridad", t: "Pedido claro" },
  { k: "recepcion", t: "Recepción (horario y trato)" },
];
export const ETIQUETAS: Record<string, string> = Object.fromEntries(
  [...CRITERIOS_AL_PROVEEDOR, ...CRITERIOS_AL_CLIENTE].map((c) => [c.k, c.t])
);
