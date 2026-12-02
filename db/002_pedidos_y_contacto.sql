-- repo.: pedidos con datos de contacto entre las partes (correr una sola vez en el SQL Editor)

-- 1) Guardar el correo en el perfil, para poder avisar y mostrarlo a la contraparte
alter table profiles add column if not exists email text;
update profiles p set email = u.email from auth.users u where u.id = p.id and p.email is null;

-- 2) Datos de contacto de la otra parte de un pedido.
--    Solo responde si quien pregunta es comprador o proveedor de ese pedido.
create or replace function contacto_pedido(p_order uuid)
returns table (
  rol text, negocio text, contacto text, telefono text, email text,
  direccion text, barrio text, horario text
)
language sql stable security definer set search_path = public as $$
  with o as (
    select o.*, d.address_id from orders o
    left join demands d on d.id = o.demand_id
    where o.id = p_order and (es_mio(o.comprador_id) or es_mio(o.proveedor_id))
  )
  select case when b.id = o.comprador_id then 'comprador' else 'proveedor' end,
         coalesce(b.nombre_fantasia, b.razon_social), pr.nombre, pr.telefono, pr.email,
         a.direccion, a.barrio, a.horario_recepcion
  from o
  join businesses b on b.id in (o.comprador_id, o.proveedor_id)
  join profiles pr on pr.id = b.owner_id
  left join addresses a on a.id = o.address_id and b.id = o.comprador_id;
$$;
grant execute on function contacto_pedido(uuid) to authenticated;
