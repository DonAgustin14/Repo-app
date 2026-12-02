-- Repo: esquema inicial del MVP (Supabase / Postgres)
-- Basado en la especificación del MVP. Lanzamiento en CABA.

create extension if not exists postgis;

-- ============ Tipos ============
create type rol_usuario as enum ('demandante', 'proveedor', 'admin');
create type tipo_factura as enum ('A', 'B', 'C', 'sin_factura');
create type frecuencia as enum ('unica', 'semanal', 'quincenal', 'mensual');
create type estado_demanda as enum ('borrador', 'abierta', 'en_evaluacion', 'adjudicada', 'entregada', 'calificada', 'vencida', 'cancelada');
create type estado_oferta as enum ('enviada', 'contraoferta', 'aceptada', 'rechazada', 'retirada', 'vencida');
create type estado_pedido as enum ('en_curso', 'entregado', 'cancelado');
create type origen_pedido as enum ('demanda', 'catalogo');

-- ============ Perfiles y negocios ============
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  nombre text not null,
  telefono text,
  roles rol_usuario[] not null default '{demandante}',
  created_at timestamptz not null default now()
);

create table businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles on delete cascade,
  razon_social text not null,
  nombre_fantasia text,
  cuit text,
  cuit_verificado boolean not null default false,
  condicion_iva text,
  tipo text not null check (tipo in ('demandante', 'proveedor')),
  descripcion text,
  logo_url text,
  -- proveedor
  pedido_minimo numeric(14,2),
  medios_pago text[],
  dias_entrega text[],
  habilitaciones text,   -- RNE / RNPA
  created_at timestamptz not null default now()
);
create index on businesses (owner_id);

create table addresses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  nombre text not null,            -- "Sucursal Palermo"
  direccion text not null,
  barrio text,                     -- barrio de CABA
  ubicacion geography(point, 4326),
  horario_recepcion text
);

-- Zonas de cobertura del proveedor, por barrio de CABA
create table coverage_zones (
  business_id uuid not null references businesses on delete cascade,
  barrio text not null,
  primary key (business_id, barrio)
);

-- ============ Rubros ============
create table categories (
  id serial primary key,
  parent_id int references categories,
  nombre text not null,
  campos_extra jsonb not null default '[]'  -- campos opcionales propios del rubro
);

create table business_categories (
  business_id uuid not null references businesses on delete cascade,
  category_id int not null references categories,
  primary key (business_id, category_id)
);

-- ============ Catálogo ============
create table products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  category_id int references categories,
  nombre text not null,
  presentacion text,
  unidad text not null,
  precio numeric(14,2),
  iva_incluido boolean not null default true,
  pedido_minimo numeric(14,2),
  stock_aprox numeric(14,2),
  promo_precio numeric(14,2),
  promo_hasta date,
  foto_url text,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============ Demandas y ofertas ============
create table demands (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  category_id int not null references categories,
  producto text not null,
  especificaciones text,
  cantidad numeric(14,2) not null,
  unidad text not null,
  frecuencia frecuencia not null default 'unica',
  address_id uuid not null references addresses,
  entregar_antes date not null,
  franja_recepcion text,
  presupuesto_ref numeric(14,2),     -- privado: los proveedores no lo ven
  pago_preferido text not null,
  factura tipo_factura not null,
  requisitos_sanitarios text,
  cierre_ofertas timestamptz not null,
  estado estado_demanda not null default 'borrador',
  -- proveedor destino: si se pidió cotización desde el catálogo
  proveedor_dirigido uuid references businesses,
  es_plantilla boolean not null default false,
  created_at timestamptz not null default now()
);
create index on demands (estado, category_id);

create table demand_attachments (
  id uuid primary key default gen_random_uuid(),
  demand_id uuid not null references demands on delete cascade,
  url text not null
);

create table offers (
  id uuid primary key default gen_random_uuid(),
  demand_id uuid not null references demands on delete cascade,
  business_id uuid not null references businesses on delete cascade,
  producto_ofrecido text not null,
  precio_unitario numeric(14,2) not null,
  iva_incluido boolean not null,
  cantidad_cubre numeric(14,2) not null,
  costo_envio numeric(14,2) not null default 0,
  precio_total_final numeric(14,2) not null,   -- con envío e IVA, para comparar
  plazo_entrega text not null,
  condiciones_pago text not null,
  valida_hasta timestamptz not null,
  factura tipo_factura not null,
  garantia text,
  comentarios text,
  estado estado_oferta not null default 'enviada',
  created_at timestamptz not null default now(),
  unique (demand_id, business_id)
);

create table demand_questions (
  id uuid primary key default gen_random_uuid(),
  demand_id uuid not null references demands on delete cascade,
  business_id uuid not null references businesses,
  pregunta text not null,
  respuesta text,
  publica boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============ Pedidos, chat y calificaciones ============
create table orders (
  id uuid primary key default gen_random_uuid(),
  origen origen_pedido not null,
  demand_id uuid references demands,
  offer_id uuid references offers,
  comprador_id uuid not null references businesses,
  proveedor_id uuid not null references businesses,
  detalle jsonb not null default '[]',  -- ítems si viene del catálogo
  total numeric(14,2) not null,
  estado estado_pedido not null default 'en_curso',
  entregado_at timestamptz,
  created_at timestamptz not null default now()
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders on delete cascade,
  autor_id uuid not null references profiles,
  texto text not null,
  created_at timestamptz not null default now()
);

-- Calificaciones ciegas: se publican cuando ambos calificaron o pasan 7 días
create table reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders on delete cascade,
  autor_business_id uuid not null references businesses,
  destino_business_id uuid not null references businesses,
  puntajes jsonb not null,   -- {"calidad":5,"plazo":4,...} o {"pago":5,"claridad":5,"recepcion":4}
  promedio numeric(3,2) not null check (promedio between 1 and 5),
  comentario text,
  respuesta text,
  publicada boolean not null default false,
  created_at timestamptz not null default now(),
  unique (order_id, autor_business_id)
);

-- ============ Seguridad (Row Level Security) ============
alter table profiles enable row level security;
alter table businesses enable row level security;
alter table addresses enable row level security;
alter table coverage_zones enable row level security;
alter table categories enable row level security;
alter table business_categories enable row level security;
alter table products enable row level security;
alter table demands enable row level security;
alter table demand_attachments enable row level security;
alter table offers enable row level security;
alter table demand_questions enable row level security;
alter table orders enable row level security;
alter table messages enable row level security;
alter table reviews enable row level security;

-- ¿El usuario actual es dueño de este negocio?
create or replace function es_mio(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from businesses where id = b and owner_id = auth.uid());
$$;

create policy "perfil propio" on profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "negocios visibles" on businesses for select using (auth.role() = 'authenticated');
create policy "negocio propio" on businesses for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "direcciones propias" on addresses for all using (es_mio(business_id)) with check (es_mio(business_id));
create policy "zonas visibles" on coverage_zones for select using (true);
create policy "zonas propias" on coverage_zones for all using (es_mio(business_id)) with check (es_mio(business_id));
create policy "rubros visibles" on categories for select using (true);
create policy "rubros del negocio visibles" on business_categories for select using (true);
create policy "rubros del negocio propios" on business_categories for all using (es_mio(business_id)) with check (es_mio(business_id));
create policy "catalogo visible" on products for select using (activo or es_mio(business_id));
create policy "catalogo propio" on products for all using (es_mio(business_id)) with check (es_mio(business_id));

-- Demandas: el dueño ve todo; los proveedores ven las abiertas (vía vista sin presupuesto)
create policy "demandas propias" on demands for all using (es_mio(business_id)) with check (es_mio(business_id));
create policy "adjuntos de demandas" on demand_attachments for select using (
  exists (select 1 from demands d where d.id = demand_id and (d.estado <> 'borrador' or es_mio(d.business_id))));

-- Ofertas: subasta cerrada. Cada proveedor ve solo las suyas; el demandante ve todas las de su demanda
create policy "ofertas propias" on offers for all using (es_mio(business_id)) with check (es_mio(business_id));
create policy "ofertas recibidas" on offers for select using (
  exists (select 1 from demands d where d.id = demand_id and es_mio(d.business_id)));
create policy "ofertas: el demandante cambia el estado" on offers for update using (
  exists (select 1 from demands d where d.id = demand_id and es_mio(d.business_id)));

create policy "preguntas" on demand_questions for select using (
  publica or es_mio(business_id) or exists (select 1 from demands d where d.id = demand_id and es_mio(d.business_id)));
create policy "preguntar" on demand_questions for insert with check (es_mio(business_id));
create policy "responder" on demand_questions for update using (
  exists (select 1 from demands d where d.id = demand_id and es_mio(d.business_id)));

create policy "pedidos de las partes" on orders for all
  using (es_mio(comprador_id) or es_mio(proveedor_id))
  with check (es_mio(comprador_id) or es_mio(proveedor_id));
create policy "chat de las partes" on messages for all using (
  exists (select 1 from orders o where o.id = order_id and (es_mio(o.comprador_id) or es_mio(o.proveedor_id))))
  with check (autor_id = auth.uid());

create policy "resenas publicadas" on reviews for select using (publicada or es_mio(autor_business_id));
create policy "calificar" on reviews for insert with check (
  es_mio(autor_business_id) and exists (
    select 1 from orders o where o.id = order_id and o.estado = 'entregado'
      and (o.comprador_id = autor_business_id or o.proveedor_id = autor_business_id)));
create policy "responder resena" on reviews for update using (es_mio(destino_business_id));

-- Vista para proveedores: demandas abiertas SIN el presupuesto de referencia
create view demandas_abiertas with (security_invoker = false) as
  select d.id, d.business_id, d.category_id, d.producto, d.especificaciones, d.cantidad, d.unidad,
         d.frecuencia, a.barrio, d.entregar_antes, d.franja_recepcion, d.pago_preferido, d.factura,
         d.requisitos_sanitarios, d.cierre_ofertas, d.proveedor_dirigido, d.created_at
  from demands d join addresses a on a.id = d.address_id
  where d.estado in ('abierta', 'en_evaluacion') and d.cierre_ofertas > now()
    and (d.proveedor_dirigido is null or es_mio(d.proveedor_dirigido));
grant select on demandas_abiertas to authenticated;

-- Reputación agregada por negocio (solo reseñas publicadas)
create view reputacion as
  select destino_business_id as business_id, round(avg(promedio), 1) as promedio, count(*) as cantidad
  from reviews where publicada group by destino_business_id;
grant select on reputacion to authenticated;

-- ============ Rubros iniciales ============
insert into categories (nombre) values
  ('Carnes'), ('Lácteos'), ('Frutas y verduras'), ('Almacén'), ('Bebidas'),
  ('Descartables y packaging'), ('Limpieza'), ('Equipamiento'), ('Panificados'), ('Pescados y mariscos');
