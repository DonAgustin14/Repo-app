# repo.

El mercado de insumos y materias primas para la gastronomía profesional. Reponé sin vueltas.

Web app mobile-first (Next.js 14 + Supabase) con la identidad del manual v1.0: Verde Despensa, Azafrán, Harina, Manrope e IBM Plex Mono.

## Qué hace este MVP

- Ingreso con enlace por correo (sin contraseñas).
- Alta del negocio: comprador (demandante) o vendedor (proveedor), con rubros y barrios de CABA donde entrega.
- Demandante: publica demandas, compara ofertas por precio final, plazo o calificación, y acepta una (crea el pedido).
- Proveedor: ve las demandas abiertas de sus rubros y barrios y envía ofertas (subasta cerrada).

## Puesta en marcha

1. Base de datos: correr `db/001_esquema_inicial.sql` en el SQL Editor de Supabase (ya hecho en el proyecto).
2. Copiar `.env.example` a `.env.local` y completar la clave publishable.
3. `npm install` y `npm run dev`.

En Supabase, en Authentication > URL Configuration, agregar la URL de la app (por ejemplo la de Vercel) en "Site URL" y `https://TU-DOMINIO/auth/callback` en "Redirect URLs".

## Publicar en Vercel

Importar el repositorio en vercel.com, cargar las dos variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`, y desplegar.
