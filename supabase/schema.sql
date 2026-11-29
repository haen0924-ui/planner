begin;

create table if not exists public.harugyeol_records (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 512),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  deleted boolean not null default false,
  version bigint not null default 1 check (version >= 1),
  mutation uuid not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.harugyeol_records enable row level security;
revoke all on public.harugyeol_records from public, anon, authenticated;
grant select, insert, update on public.harugyeol_records to authenticated;

drop policy if exists harugyeol_read_self on public.harugyeol_records;
create policy harugyeol_read_self on public.harugyeol_records for select to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists harugyeol_insert_self on public.harugyeol_records;
create policy harugyeol_insert_self on public.harugyeol_records for insert to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists harugyeol_update_self on public.harugyeol_records;
create policy harugyeol_update_self on public.harugyeol_records for update to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create or replace function public.harugyeol_save(
  p_id text, p_base bigint, p_mutation uuid, p_payload jsonb, p_deleted boolean
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  account_id uuid := auth.uid();
  saved public.harugyeol_records;
begin
  if account_id is null then
    raise exception 'Authentication required';
  end if;
  if p_id is null or p_base is null or p_base < 0 or p_mutation is null
     or p_deleted is null or p_payload is null or p_payload->>'id' is distinct from p_id then
    raise exception 'Invalid record';
  end if;

  if p_base = 0 then
    insert into public.harugyeol_records (user_id,id,payload,deleted,mutation)
    values (account_id,p_id,p_payload,p_deleted,p_mutation)
    on conflict (user_id,id) do nothing returning * into saved;
  else
    update public.harugyeol_records as r
    set payload = p_payload, deleted = p_deleted, version = r.version + 1,
        mutation = p_mutation, updated_at = now()
    where r.user_id = account_id and r.id = p_id and r.version = p_base
    returning * into saved;
  end if;
  if saved.id is null then
    select * into saved
    from public.harugyeol_records as r
    where r.user_id = account_id and r.id = p_id;
  end if;
  return jsonb_build_object('ok',coalesce(saved.mutation = p_mutation,false),
    'row',case when saved.id is null then null else to_jsonb(saved)-'user_id' end);
end;
$$;

revoke all on function public.harugyeol_save(text,bigint,uuid,jsonb,boolean) from public, anon;
grant execute on function public.harugyeol_save(text,bigint,uuid,jsonb,boolean) to authenticated;
commit;
