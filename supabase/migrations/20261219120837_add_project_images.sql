create table public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id text not null references public.projects (id) on delete cascade,
  storage_path text not null unique,
  alt text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index project_images_project_sort_idx
  on public.project_images (project_id, sort_order, created_at);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-images',
  'project-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
);

grant select on public.project_images to anon, authenticated;
grant select, insert, update, delete on public.project_images to authenticated;
grant select, insert, update, delete on public.project_images to service_role;

alter table public.project_images enable row level security;

create policy "public can read project images"
on public.project_images
for select
to anon, authenticated
using (true);

create policy "admins can insert project images"
on public.project_images
for insert
to authenticated
with check (
  exists (
    select 1 from public.cms_admins
    where user_id = (select auth.uid())
  )
);

create policy "admins can update project images"
on public.project_images
for update
to authenticated
using (
  exists (
    select 1 from public.cms_admins
    where user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.cms_admins
    where user_id = (select auth.uid())
  )
);

create policy "admins can delete project images"
on public.project_images
for delete
to authenticated
using (
  exists (
    select 1 from public.cms_admins
    where user_id = (select auth.uid())
  )
);

create policy "admins can read project image objects"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'project-images'
  and exists (
    select 1 from public.cms_admins
    where user_id = (select auth.uid())
  )
);

create policy "admins can upload project image objects"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'project-images'
  and exists (
    select 1 from public.cms_admins
    where user_id = (select auth.uid())
  )
);

create policy "admins can update project image objects"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'project-images'
  and exists (
    select 1 from public.cms_admins
    where user_id = (select auth.uid())
  )
)
with check (
  bucket_id = 'project-images'
  and exists (
    select 1 from public.cms_admins
    where user_id = (select auth.uid())
  )
);

create policy "admins can delete project image objects"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'project-images'
  and exists (
    select 1 from public.cms_admins
    where user_id = (select auth.uid())
  )
);
