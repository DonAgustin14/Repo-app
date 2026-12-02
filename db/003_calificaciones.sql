-- repo.: calificaciones ciegas (correr una sola vez en el SQL Editor, después del 002)
-- Una calificación se publica cuando las dos partes calificaron, o cuando pasan 7 días.

create or replace function publicar_si_ambos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from reviews r
             where r.order_id = new.order_id and r.autor_business_id = new.destino_business_id) then
    update reviews set publicada = true where order_id = new.order_id;
  end if;
  return new;
end $$;

drop trigger if exists tr_publicar_si_ambos on reviews;
create trigger tr_publicar_si_ambos after insert on reviews
  for each row execute function publicar_si_ambos();

-- Pasados 7 días se ven igual, aunque la otra parte no haya calificado
drop policy if exists "resenas publicadas" on reviews;
create policy "resenas publicadas" on reviews for select using (
  publicada or created_at < now() - interval '7 days' or es_mio(autor_business_id));

create or replace view reputacion as
  select destino_business_id as business_id, round(avg(promedio), 1) as promedio, count(*) as cantidad
  from reviews
  where publicada or created_at < now() - interval '7 days'
  group by destino_business_id;
grant select on reputacion to authenticated;
