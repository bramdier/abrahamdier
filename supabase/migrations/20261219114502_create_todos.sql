-- Temporary connection-check table. Safe to drop after the app can read it.
create table public.todos (
  id bigint generated always as identity primary key,
  title text not null
);

insert into public.todos (title)
values ('Connected to Supabase');

grant select on public.todos to anon, authenticated;
grant select, insert, update, delete on public.todos to service_role;

alter table public.todos enable row level security;

create policy "public can read todos"
on public.todos
for select
to anon, authenticated
using (true);
