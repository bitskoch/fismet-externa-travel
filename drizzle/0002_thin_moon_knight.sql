ALTER TABLE "ausencias" ADD COLUMN "destino" text;
--> statement-breakpoint
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('viaticos', 'viaticos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;
--> statement-breakpoint
create policy ver_viaticos on storage.objects for select to authenticated using (
  bucket_id = 'viaticos' and exists (
    select 1 from public.ausencias a
    where a.id::text = (storage.foldername(name))[2]
      and a.user_id::text = (storage.foldername(name))[1]
      and a.tipo = 'viaje'
      and (a.user_id = auth.uid() or public.es_admin())
  )
);
--> statement-breakpoint
create policy subir_viaticos on storage.objects for insert to authenticated with check (
  bucket_id = 'viaticos' and exists (
    select 1 from public.ausencias a
    where a.id::text = (storage.foldername(name))[2]
      and a.user_id::text = (storage.foldername(name))[1]
      and a.user_id = auth.uid() and a.tipo = 'viaje' and not public.es_admin()
  )
);
--> statement-breakpoint
create policy borrar_viaticos on storage.objects for delete to authenticated using (
  bucket_id = 'viaticos' and exists (
    select 1 from public.ausencias a
    where a.id::text = (storage.foldername(name))[2]
      and a.user_id::text = (storage.foldername(name))[1]
      and a.user_id = auth.uid() and not public.es_admin()
  )
);
