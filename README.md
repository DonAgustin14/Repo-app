# repo.

El mercado de insumos y materias primas para la gastronomía profesional. Reponé sin vueltas.

Web app mobile-first (Next.js 14 + Supabase) con la identidad del manual v1.0: Verde Despensa, Azafrán, Harina, Manrope e IBM Plex Mono.

## Qué hace este MVP

- Ingreso con enlace por correo (sin contraseñas).
- Alta del negocio: comprador (demandante) o vendedor (proveedor), con rubros y barrios de CABA donde entrega.
- Demandante: publica demandas, compara ofertas por precio final, plazo o calificación, y acepta una (crea el pedido).
- Proveedor: ve las demandas abiertas de sus rubros y barrios y envía ofertas (subasta cerrada).
- Pedido acordado: las dos partes ven el aviso en el inicio, los datos de contacto de la otra, un botón de WhatsApp y un chat del pedido. El comprador marca el pedido como recibido.
- Aviso por correo a las dos partes al aceptar una oferta (opcional, con Resend).
- Calificaciones ciegas: después de recibido, cada parte califica a la otra por criterio; se publican cuando califican los dos o a los 7 días.

## Puesta en marcha

1. Base de datos: correr en orden `db/001_esquema_inicial.sql` , `db/002_pedidos_y_contacto.sql` , `db/003_calificaciones.sql`, `db/004_chat_en_vivo.sql` y `db/005_aviso_calificacion.sql` en el SQL Editor de Supabase.
2. Copiar `.env.example` a `.env.local` y completar la clave publishable.
3. `npm install` y `npm run dev`.

En Supabase, en Authentication > URL Configuration, agregar la URL de la app (por ejemplo la de Vercel) en "Site URL" y `https://TU-DOMINIO/auth/callback` en "Redirect URLs".

## Publicar en Vercel

Importar el repositorio en vercel.com, cargar las dos variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`, y desplegar.
