-- Shellui readers: read access for Shellui identity tokens (additive, non-destructive).
-- A Shellui EU access token has iss, user_id and company_id but no sub, so auth.uid() cannot be used.
-- Membership is granted per issuer to a Shellui user ("user:<id>") or to every member of a Shellui company ("company:<id>").
-- professional_contacts, archive_collection_members, storage_roots and integrity_checks get no Shellui policy.

create table if not exists public.archive_collection_external_members (
  archive_collection_id uuid not null references public.archive_collections (id) on delete cascade,
  issuer text not null check (issuer ~ '^https://'),
  subject text not null check (subject ~ '^(user|company):[0-9]+$'),
  role text not null default 'lecteur' check (role in ('lecteur')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (archive_collection_id, issuer, subject)
);
comment on table public.archive_collection_external_members is
  'Lecteurs externes (jetons Shellui) par fonds. Attribution uniquement par administration serveur.';
alter table public.archive_collection_external_members enable row level security;

create or replace function public.shellui_collection_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.archive_collection_id
  from public.archive_collection_external_members m
  where m.is_active
    and m.issuer = (select auth.jwt() ->> 'iss')
    and (
      m.subject = 'user:' || (select auth.jwt() ->> 'user_id')
      or m.subject = 'company:' || (select auth.jwt() ->> 'company_id')
    )
$$;
revoke all on function public.shellui_collection_ids() from public, anon;
grant execute on function public.shellui_collection_ids() to authenticated;

drop policy if exists shellui_readers_select on public.archive_collections;
create policy shellui_readers_select on public.archive_collections
  for select to authenticated
  using (id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.agreements;
create policy shellui_readers_select on public.agreements
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.annotations;
create policy shellui_readers_select on public.annotations
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.collection_session_professionals;
create policy shellui_readers_select on public.collection_session_professionals
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.collection_sessions;
create policy shellui_readers_select on public.collection_sessions
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.documented_practices;
create policy shellui_readers_select on public.documented_practices
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.file_copies;
create policy shellui_readers_select on public.file_copies
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.files;
create policy shellui_readers_select on public.files
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.know_how;
create policy shellui_readers_select on public.know_how
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.know_how_production_resources;
create policy shellui_readers_select on public.know_how_production_resources
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.know_how_relationships;
create policy shellui_readers_select on public.know_how_relationships
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.know_how_steps;
create policy shellui_readers_select on public.know_how_steps
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.know_how_trades;
create policy shellui_readers_select on public.know_how_trades
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.locations;
create policy shellui_readers_select on public.locations
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.organizations;
create policy shellui_readers_select on public.organizations
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.practice_sources;
create policy shellui_readers_select on public.practice_sources
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.practice_steps;
create policy shellui_readers_select on public.practice_steps
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.production_resources;
create policy shellui_readers_select on public.production_resources
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.professional_affiliations;
create policy shellui_readers_select on public.professional_affiliations
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.professional_know_how;
create policy shellui_readers_select on public.professional_know_how
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.professional_trades;
create policy shellui_readers_select on public.professional_trades
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.professionals;
create policy shellui_readers_select on public.professionals
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.resource_know_how;
create policy shellui_readers_select on public.resource_know_how
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.resource_production_resources;
create policy shellui_readers_select on public.resource_production_resources
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.resource_professionals;
create policy shellui_readers_select on public.resource_professionals
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.resource_rights;
create policy shellui_readers_select on public.resource_rights
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.resources;
create policy shellui_readers_select on public.resources
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.source_passages;
create policy shellui_readers_select on public.source_passages
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.step_know_how;
create policy shellui_readers_select on public.step_know_how
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.trades;
create policy shellui_readers_select on public.trades
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.transcript_segments;
create policy shellui_readers_select on public.transcript_segments
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.transcripts;
create policy shellui_readers_select on public.transcripts
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));

drop policy if exists shellui_readers_select on public.translations;
create policy shellui_readers_select on public.translations
  for select to authenticated
  using (archive_collection_id in (select public.shellui_collection_ids()));
