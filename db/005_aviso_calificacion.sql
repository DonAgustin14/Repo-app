-- repo.: aviso de calificación recibida (correr una sola vez en el SQL Editor)
-- Marca si quien recibió la calificación ya la vio, para mostrarle el aviso una sola vez.
alter table reviews add column if not exists visto_destino boolean not null default false;
