create table public.cms_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.project_sections (
  id text primary key check (id in ('work', 'built')),
  label text not null,
  range_text text not null
);

create table public.projects (
  id text primary key,
  collection text not null check (collection in ('work', 'built')),
  title text not null,
  company text,
  year integer,
  description text not null default '',
  tags text[] not null default '{}',
  link text,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create index projects_collection_sort_idx
  on public.projects (collection, sort_order, title);

insert into public.cms_admins (user_id)
values ('ab6da200-65ca-4f33-85c9-4035d18c9f92');

insert into public.project_sections (id, label, range_text)
values
  ('work', 'Work Projects Concept', '2019 - Present'),
  ('built', 'Projects', 'Project i''ve built');

insert into public.projects (id, collection, title, company, year, description, tags, link, sort_order)
values
  ('erp-trans-continent', 'work', 'Enterprise Resource Planning (ERP)', 'Trans Continent', null, 'Integrated ERP web application streamlining end-to-end logistics—shipment management, container tracking, operational reporting, customer services, and admin processes. The core operational backbone improving visibility, efficiency, and data accuracy.', array['Enterprise Systems', 'Logistics', 'Web Application'], null, 1),
  ('ctms', 'work', 'Container Tracking Management System', 'Trans Continent', null, 'Real-time visibility into container movements throughout the logistics lifecycle. Enables teams and customers to track status, locations, and movement history—reducing manual tracking and improving transparency.', array['Tracking', 'Real-time', 'Logistics'], null, 2),
  ('wms', 'work', 'Warehouse Management System', 'Trans Continent', null, 'Warehouse management solution optimizing inventory control, inbound/outbound operations, stock monitoring, and warehouse utilization for improved accuracy and operational productivity.', array['WMS', 'Inventory', 'Operations'], null, 3),
  ('ai-customer-service', 'work', 'AI-Powered Customer Service Automation', 'Trans Continent', null, 'Intelligent customer service platform leveraging Agentic AI to assist logistics and support teams—automating inquiries, operational requests, and knowledge retrieval for faster, consistent responses.', array['Agentic AI', 'Automation', 'Customer Service'], null, 4),
  ('dsas', 'work', 'Dynamic Scheduling Automation System', 'Semesta Energy Services', null, 'AI/ML-powered planning platform for petroleum distribution—optimizing scheduling and transportation for crude oil, LPG, fuel, and intermediates with predictive scenarios and route recommendations.', array['AI', 'ML', 'Energy Supply Chain'], null, 5),
  ('gms', 'work', 'General Management System', 'KB Insurance', null, 'Comprehensive operational platform supporting procurement, warehouse management, asset management, and general affairs—centralizing workflows and improving organizational efficiency.', array['Enterprise', 'Insurance', 'Operations'], null, 6),
  ('pms', 'work', 'Policy Management System', 'KB Insurance', null, 'Insurance policy management platform for lifecycle management, issuance, endorsements, customer data, and operational reporting—with data integrity and regulatory compliance built in.', array['Insurance', 'Policy Lifecycle', 'Compliance'], null, 7),
  ('bpk-education', 'work', 'International Education & Assessment', 'BPK PENABUR', null, 'Delivered IGCSE curriculum instruction and facilitated academic assessments for international students—creating engaging learning environments and supporting achievement of global academic standards.', array['IGCSE', 'Education', 'Assessment'], null, 8),
  ('lepkom-lms', 'work', 'Learning Management System', 'LEPKOM Gunadarma', null, 'Implemented and supported LMS solutions for higher education—deploying digital learning platforms, supporting academic operations, and enhancing ed-tech adoption across campus stakeholders.', array['LMS', 'Higher Education', 'Ed-Tech'], null, 9),
  ('dierhaul', 'built', 'Dierhaul', null, null, 'One-stop solution system for logistic operational management.', array['Logistics'], 'https://www.dierhaul.my.id/', 1),
  ('tcontinent', 'built', 'Landing Page for Trans Continent', null, null, 'Landing page for Trans Continent, a logistics company.', array['Logistics', 'Web'], 'https://tcontinent.com/', 2),
  ('soes-sorgawi', 'built', 'Landing Page for Soes Sorgawi', null, null, 'Landing page for Soes Sorgawi', array['Food', 'Web'], 'https://soessorgawi.industries.my.id/', 3),
  ('eprocurement', 'built', 'eProcurement', null, null, 'Procurement management system for vendor and purchasing workflows.', array['Procurement', 'Enterprise'], 'https://ebusiness.kbinsure.co.id/vendor/user/login', 4),
  ('loja-app', 'built', 'Loja App', null, null, 'Blogging and personal writing website for sharing thoughts, experiences, and insights.', array['Mobile', 'Personal'], 'https://loja.my.id', 5);

grant select on public.project_sections to anon, authenticated;
grant select on public.projects to anon, authenticated;
grant select, insert, update, delete on public.project_sections to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select on public.cms_admins to authenticated;
grant select, insert, update, delete on public.project_sections to service_role;
grant select, insert, update, delete on public.projects to service_role;
grant select, insert, update, delete on public.cms_admins to service_role;

alter table public.cms_admins enable row level security;
alter table public.project_sections enable row level security;
alter table public.projects enable row level security;

create policy "public can read project sections"
on public.project_sections
for select
to anon, authenticated
using (true);

create policy "public can read projects"
on public.projects
for select
to anon, authenticated
using (true);

create policy "admins can read own admin row"
on public.cms_admins
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "admins can insert project sections"
on public.project_sections
for insert
to authenticated
with check (
  exists (
    select 1 from public.cms_admins
    where user_id = (select auth.uid())
  )
);

create policy "admins can update project sections"
on public.project_sections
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

create policy "admins can insert projects"
on public.projects
for insert
to authenticated
with check (
  exists (
    select 1 from public.cms_admins
    where user_id = (select auth.uid())
  )
);

create policy "admins can update projects"
on public.projects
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

create policy "admins can delete projects"
on public.projects
for delete
to authenticated
using (
  exists (
    select 1 from public.cms_admins
    where user_id = (select auth.uid())
  )
);
