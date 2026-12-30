alter table usuarios add constraint usuarios_auth_fk foreign key (id) references auth.users(id) on delete cascade;
--> statement-breakpoint
create function crear_perfil() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into usuarios (id, nombre) values (new.id, coalesce(new.email, 'Sin nombre')); return new; end $$;
--> statement-breakpoint
create trigger al_crear_usuario after insert on auth.users for each row execute function crear_perfil();
--> statement-breakpoint
create function es_admin() returns boolean language sql stable security definer set search_path = public as $$
select exists (select 1 from usuarios where id = auth.uid() and rol = 'admin') $$;
--> statement-breakpoint
alter table areas enable row level security;
alter table usuarios enable row level security;
alter table ausencias enable row level security;
alter table comprobantes enable row level security;
--> statement-breakpoint
revoke all on areas, usuarios, ausencias, comprobantes from anon, authenticated;
grant select on areas, usuarios to authenticated;
grant select, insert, update, delete on ausencias, comprobantes to authenticated;
--> statement-breakpoint
create policy ver_areas on areas for select to authenticated using (true);
create policy ver_usuarios on usuarios for select to authenticated using (id = auth.uid() or es_admin());
--> statement-breakpoint
create policy ver on ausencias for select to authenticated using (user_id = auth.uid() or es_admin());
create policy crear on ausencias for insert to authenticated with check (user_id = auth.uid() and not es_admin());
create policy editar on ausencias for update to authenticated using (user_id = auth.uid() and not es_admin()) with check (user_id = auth.uid());
create policy borrar on ausencias for delete to authenticated using (user_id = auth.uid() and not es_admin());
--> statement-breakpoint
create policy ver on comprobantes for select to authenticated using (exists (select 1 from ausencias a where a.id = ausencia_id));
create policy modificar on comprobantes for all to authenticated
using (exists (select 1 from ausencias a where a.id = ausencia_id and a.user_id = auth.uid()))
with check (exists (select 1 from ausencias a where a.id = ausencia_id and a.user_id = auth.uid()));
