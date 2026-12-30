-- Se conservan las columnas y tablas históricas de áreas para no perder datos.
-- La aplicación deja de consultarlas y se retira el acceso público a la tabla.
revoke all on public.areas from anon, authenticated;
--> statement-breakpoint
alter table public.usuarios add column alias text;
--> statement-breakpoint
update public.usuarios u
set alias = left(coalesce(
  case when nullif(trim(u.nombre), '') is not null and position('@' in u.nombre) = 0 then trim(u.nombre) end,
  nullif(trim(initcap(regexp_replace(split_part(coalesce(a.email, u.nombre), '@', 1), '[._-]+', ' ', 'g'))), ''),
  'Usuario'
), 80)
from auth.users a where a.id = u.id;
--> statement-breakpoint
update public.usuarios set alias = 'Usuario' where alias is null;
--> statement-breakpoint
alter table public.usuarios alter column alias set not null;
--> statement-breakpoint
create or replace function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  nuevo_alias text;
begin
  nuevo_alias := coalesce(nullif(trim(new.raw_user_meta_data->>'alias'), ''),
    nullif(trim(initcap(regexp_replace(split_part(coalesce(new.email, 'Usuario'), '@', 1), '[._-]+', ' ', 'g'))), ''), 'Usuario');
  insert into public.usuarios (id, nombre, alias)
  values (new.id, coalesce(new.email, 'Sin nombre'), left(nuevo_alias, 80));
  return new;
end $$;
--> statement-breakpoint
grant update (alias) on public.usuarios to authenticated;
--> statement-breakpoint
create policy editar_alias_admin on public.usuarios for update to authenticated
using (public.es_admin()) with check (public.es_admin());
