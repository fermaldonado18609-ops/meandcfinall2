-- ME & MY LOVE — esquema inicial para dos personas que comparten un único acceso.
-- Ejecutar completo en Supabase > SQL Editor.

create table if not exists public.couple_space (
  id text primary key default 'main' check (id = 'main'),
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

alter table public.couple_space enable row level security;

drop policy if exists "shared couple account can read" on public.couple_space;
drop policy if exists "shared couple account can insert" on public.couple_space;
drop policy if exists "shared couple account can update" on public.couple_space;

create policy "shared couple account can read"
  on public.couple_space for select to authenticated using (true);
create policy "shared couple account can insert"
  on public.couple_space for insert to authenticated with check (true);
create policy "shared couple account can update"
  on public.couple_space for update to authenticated using (true) with check (true);

insert into public.couple_space (id, payload)
values ('main', '{}'::jsonb)
on conflict (id) do nothing;

-- Bucket privado para fotos. Las imágenes no quedan públicas por URL.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('couple-photos', 'couple-photos', false, 10485760, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do nothing;

drop policy if exists "shared couple account can read photos" on storage.objects;
drop policy if exists "shared couple account can upload photos" on storage.objects;
drop policy if exists "shared couple account can update photos" on storage.objects;
drop policy if exists "shared couple account can delete photos" on storage.objects;

create policy "shared couple account can read photos"
  on storage.objects for select to authenticated using (bucket_id = 'couple-photos');
create policy "shared couple account can upload photos"
  on storage.objects for insert to authenticated with check (bucket_id = 'couple-photos');
create policy "shared couple account can update photos"
  on storage.objects for update to authenticated using (bucket_id = 'couple-photos') with check (bucket_id = 'couple-photos');
create policy "shared couple account can delete photos"
  on storage.objects for delete to authenticated using (bucket_id = 'couple-photos');

-- Realtime para detectar cambios hechos desde el otro dispositivo.
do $$ begin
  alter publication supabase_realtime add table public.couple_space;
exception when duplicate_object then null;
end $$;
