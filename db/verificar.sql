-- Repo: verificar que el esquema quedó creado. Solo lee, no cambia nada.
select 'tablas' as que, count(*) as hay, 14 as esperado
  from information_schema.tables
 where table_schema = 'public' and table_type = 'BASE TABLE'
   and table_name in ('profiles','businesses','addresses','coverage_zones','categories','business_categories','products','demands','demand_attachments','offers','demand_questions','orders','messages','reviews')
union all
select 'vistas', count(*), 2 from information_schema.views
 where table_schema = 'public' and table_name in ('demandas_abiertas','reputacion')
union all
select 'rubros cargados', (select count(*) from public.categories), 10
union all
select 'reglas de seguridad', count(*), 24 from pg_policies where schemaname = 'public';
