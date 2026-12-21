-- NEW, DEDICATED DATABASE ONLY. Never apply to an existing database without a verified backup.
-- Private tables: browser roles have no access. Requests are authorized by the private Site gateway.
begin;
create table public.mm_workspaces (
 owner_id text primary key,
 state jsonb not null,
 revision integer not null default 0,
 updated_at timestamptz not null default now()
);
create table public.mm_snapshots (
 id bigint generated always as identity primary key,
 owner_id text not null,
 revision integer not null,
 state jsonb not null,
 created_at timestamptz not null default now()
);
alter table public.mm_workspaces enable row level security;
alter table public.mm_snapshots enable row level security;
revoke all on public.mm_workspaces, public.mm_snapshots from anon, authenticated;
create function public.mm_read_workspace(p_owner text) returns jsonb
language sql security definer set search_path='' as $$
 select state from public.mm_workspaces where owner_id=p_owner;
$$;
create function public.mm_update_workspace(p_owner text,p_revision integer,p_change jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare s jsonb; rev integer; item jsonb; eid text; msg text; found_item boolean;
begin
 insert into public.mm_workspaces(owner_id,state) values(p_owner,'{"entries":[],"activity":[],"target":50000,"start":"2026-09-05","revision":0}') on conflict do nothing;
 select state,revision into s,rev from public.mm_workspaces where owner_id=p_owner for update;
 if rev<>p_revision then raise exception 'revision_conflict';end if;
 -- Backup succeeds before mutation; both commit or roll back together.
 insert into public.mm_snapshots(owner_id,revision,state) values(p_owner,rev,s);
 if p_change->>'action'='goal' then
  s=jsonb_set(jsonb_set(s,'{target}',p_change->'target'),'{start}',p_change->'start');msg='Updated weekly revenue target';
 elsif p_change->>'action'='save' then
  item=p_change->'entry';eid=item->>'id';
  select exists(select 1 from jsonb_array_elements(s->'entries') e where e->>'id'=eid) into found_item;
  if found_item then
   select jsonb_set(s,'{entries}',jsonb_agg(case when e->>'id'=eid then item||jsonb_build_object('created',e->'created') else e end)) into s from jsonb_array_elements(s->'entries') e;
  else
   s=jsonb_set(s,'{entries}',(s->'entries')||jsonb_build_array(item));
  end if;
  msg=(case when found_item then 'Updated ' else 'Added ' end)||(item->>'kind')||': '||(item->>'title');
 else raise exception 'invalid_action';end if;
 s=jsonb_set(s,'{activity}',jsonb_build_array(jsonb_build_object('id',gen_random_uuid(),'text',msg,'time',now()))||(s->'activity'));
 s=jsonb_set(s,'{revision}',to_jsonb(rev+1));
 update public.mm_workspaces set state=s,revision=rev+1,updated_at=now() where owner_id=p_owner;
 return s;
end; $$;
revoke all on function public.mm_read_workspace(text) from public,anon,authenticated;
revoke all on function public.mm_update_workspace(text,integer,jsonb) from public,anon,authenticated;
grant execute on function public.mm_read_workspace(text) to service_role;
grant execute on function public.mm_update_workspace(text,integer,jsonb) to service_role;
commit;
