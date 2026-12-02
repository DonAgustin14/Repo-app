// Avisos por correo con Resend. Si no hay clave configurada, no hace nada:
// el aviso dentro de la app funciona igual.
type Aviso = { para: string; asunto: string; texto: string };

export async function enviarCorreo({ para, asunto, texto }: Aviso) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.AVISOS_FROM; // ej: "repo. <avisos@tudominio.com.ar>"
  if (!key || !from || !para) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [para], subject: asunto, text: texto }),
    });
  } catch {
    // Un aviso que falla no frena el pedido.
  }
}

export function linkWhatsApp(telefono: string | null | undefined, texto: string) {
  if (!telefono) return null;
  let d = telefono.replace(/\D/g, "");
  if (d.startsWith("0")) d = d.slice(1);
  if (d.startsWith("15")) d = d.slice(2);
  if (!d.startsWith("54")) d = "549" + d;
  return `https://wa.me/${d}?text=${encodeURIComponent(texto)}`;
}

export function urlApp() {
  return process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
}
