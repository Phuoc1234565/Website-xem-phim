-- All tables and the privileged entry point stay outside the Data API schema.
create schema editorial;
revoke all on schema editorial from public, anon, authenticated;
-- A random server capability (only its digest is provisioned) binds mutations to Next.
create table editorial.gateway (
  singleton boolean primary key default true check(singleton),
  digest bytea not null check(octet_length(digest)=32)
);
alter table editorial.gateway enable row level security;
create table editorial.staff_roles (
  actor uuid primary key references auth.users(id) on delete cascade,
  kind text not null check (kind in ('editor','admin'))
);
create table editorial.assets (
  id text primary key check (id ~ '^[a-z0-9-]{1,72}$'),
  label text not null check (length(label) between 1 and 100),
  owner_id uuid references auth.users(id),
  video text not null check (video ~ '^[0-9a-f]{64}$'),
  poster text not null check (poster ~ '^[0-9a-f]{64}$'),
  vtt text check (vtt ~ '^[0-9a-f]{64}$'),
  burned boolean not null,
  enabled boolean not null default true,
  check (not burned or vtt is null)
);
create table editorial.series (
  slug text primary key check (length(slug) between 1 and 100 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  editor uuid references auth.users(id)
);
create table editorial.episodes (
  slug text not null references editorial.series,
  season integer not null check (season between 1 and 999),
  episode integer not null check (episode between 1 and 99999),
  id text generated always as (slug || '/' || season::text || '/' || episode::text) stored primary key,
  version integer not null default 0,
  state text not null default 'draft' check (state in ('draft','review','idle')),
  draft jsonb,
  feedback text,
  live integer,
  changed_at timestamptz not null default now(),
  check ((state='idle') = (draft is null))
);
-- Immutable, approved snapshots only. An episode may also have an independent draft.
create table editorial.releases (
  item text not null references editorial.episodes(id),
  rev integer not null,
  body jsonb not null,
  asset text not null references editorial.assets,
  expires timestamptz,
  released_at timestamptz not null default now(),
  primary key(item,rev)
);
alter table editorial.episodes add foreign key (id,live) references editorial.releases(item,rev);
create table editorial.events (
  seq bigint generated always as identity primary key,
  item text not null references editorial.episodes(id),
  actor uuid not null,
  action text not null,
  version integer not null,
  before_rev integer,
  after_rev integer,
  reason text,
  happened_at timestamptz not null default now(),
  unique(item,version)
);
alter table editorial.staff_roles enable row level security;
alter table editorial.assets enable row level security;
alter table editorial.series enable row level security;
alter table editorial.episodes enable row level security;
alter table editorial.releases enable row level security;
alter table editorial.events enable row level security;
revoke all on all tables in schema editorial from public, anon, authenticated;
revoke all on all sequences in schema editorial from public, anon, authenticated;
create index episodes_series on editorial.episodes(slug);
create index series_editor on editorial.series(editor);
create index assets_editor on editorial.assets(owner_id);
create index releases_asset on editorial.releases(asset);

create view editorial.visible as
  select e.id,e.slug,e.season,e.episode,r.rev,r.body,r.asset,r.expires,e.changed_at
  from editorial.episodes e join editorial.releases r on (r.item,r.rev)=(e.id,e.live)
  join editorial.assets a on a.id=r.asset
  where a.enabled and (r.expires is null or r.expires>statement_timestamp());
revoke all on editorial.visible from public, anon, authenticated;

-- Recheck the immutable asset record, rights and schedule on every transition to public.
create function editorial.check_release(b jsonb) returns timestamptz
language plpgsql security invoker set search_path='' as $$
declare a editorial.assets; expiry timestamptz; stamp text;
begin
  select * into a from editorial.assets where id=b->>'asset' and enabled for share;
  if not found then raise exception 'source'; end if;
  if not coalesce((b->>'rights') in ('project','licensed') and
     length(btrim(b->>'evidence')) between 5 and 2000 and
     length(btrim(b->>'cut')) between 1 and 100 and
     length(btrim(b->>'language')) between 1 and 60 and
     length(btrim(b->>'description')) between 1 and 1800 and
     length(btrim(b->>'genre')) between 1 and 80 and
     b->'checked'='true'::jsonb,false) then raise exception 'rights'; end if;
  if not coalesce(case when a.burned then b->>'captions'='burned-in'
      else b->>'captions'='none' or (b->>'captions'='webvtt' and a.vtt is not null) end,false)
      then raise exception 'captions'; end if;
  foreach stamp in array array[b->>'expires', b->>'scheduledAt'] loop
    if nullif(stamp,'') is not null and
       (stamp !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9](\.[0-9]+)?)?(Z|[+-][0-9]{2}:[0-5][0-9])$'
        or not isfinite(stamp::timestamptz)) then raise exception 'date'; end if;
  end loop;
  expiry := nullif(b->>'expires','')::timestamptz;
  if expiry<=clock_timestamp() then raise exception 'expired'; end if;
  if nullif(b->>'scheduledAt','')::timestamptz>clock_timestamp() then raise exception 'future'; end if;
  return expiry;
end $$;

create function editorial.dispatch(cmd jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid(); staff text; op text := cmd->>'action';
  target text := cmd->>'item'; expected integer := (cmd->>'version')::integer;
  b jsonb := cmd->'body'; e editorial.episodes; a editorial.assets;
  slug_key text := split_part(target,'/',1); assigned uuid;
  previous integer; selected integer; expiry timestamptz;
  why text := cmd->>'reason'; result jsonb;
begin
  if op='visible' then
    return to_jsonb(exists(select 1 from editorial.visible
      where id=target or slug=target));
  end if;
  if op='catalog' then
    -- Explicit projection: never return arbitrary draft JSON, evidence or asset paths.
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',id,'slug',slug,'season',season,'episode',episode,'rev',rev,
      'title',body->>'title','name',body->>'name','genre',body->>'genre',
      'year',(body->>'year')::integer,'quarter',body->>'quarter','description',body->>'description',
      'language',body->>'language','captions',body->>'captions','rights',body->>'rights',
      'scheduledAt',nullif(body->>'scheduledAt','')
    ) order by changed_at desc,id),'[]') into result from editorial.visible;
    return result;
  end if;
  if op='file' then
    -- Only the media server needs internal asset records.
    if not exists (select 1 from editorial.gateway where digest=sha256(convert_to(cmd->>'gateway','UTF8')))
      then raise exception 'denied' using errcode='42501'; end if;
    select to_jsonb(x) into result from (
      select p.id,p.video,p.poster,case when v.body->>'captions'='webvtt' then p.vtt end as vtt
      from editorial.visible v join editorial.assets p on p.id=v.asset
      where v.id=target and v.rev=(cmd->>'rev')::integer
    ) x;
    return result;
  end if;
  select kind into staff from editorial.staff_roles where actor=uid for share;
  if staff is null then raise exception 'denied' using errcode='42501'; end if;
  if op='desk' then
    return jsonb_build_object('role',staff,'actor',uid,
      'items',coalesce((select jsonb_agg(to_jsonb(q) order by q.changed_at desc,q.id) from (
        select i.*, s.editor,
          coalesce((select jsonb_agg(jsonb_build_object('rev',r.rev,'body',r.body,
            'released',r.released_at,'valid',p.enabled and (r.expires is null or r.expires>now()))
            order by r.rev desc) from editorial.releases r join editorial.assets p on p.id=r.asset
            where r.item=i.id),'[]') as history
        from editorial.episodes i join editorial.series s on s.slug=i.slug
        where staff='admin' or s.editor=uid
      ) q),'[]'),
      'assets',coalesce((select jsonb_agg(to_jsonb(p) order by p.label) from editorial.assets p
        where staff='admin' or p.owner_id=uid or exists (
          select 1 from editorial.series s join editorial.episodes i on i.slug=s.slug
          where s.editor=uid and (i.draft->>'asset'=p.id or exists (
            select 1 from editorial.releases r where r.item=i.id and r.asset=p.id)))),'[]'),
      'events',case when staff='admin' then coalesce((select jsonb_agg(to_jsonb(v) order by v.seq desc)
        from (select * from editorial.events order by seq desc limit 200) v),'[]') else '[]'::jsonb end);
  end if;
  if not exists (select 1 from editorial.gateway where digest=sha256(convert_to(cmd->>'gateway','UTF8')))
    then raise exception 'denied' using errcode='42501'; end if;
  if op is null or op not in ('save','submit','return','publish','hide','rollback')
      or (op in ('save','submit') and staff<>'editor')
      or (op not in ('save','submit') and staff<>'admin')
    then raise exception 'denied' using errcode='42501'; end if;
  if target is null or target !~ '^[a-z0-9-]{1,100}/[1-9][0-9]{0,2}/[1-9][0-9]{0,4}$' or expected is null
    then raise exception 'invalid'; end if;
  if op='save' and expected=0 then
    insert into editorial.series values(slug_key,uid) on conflict do nothing;
  end if;
  select editor into assigned from editorial.series where slug=slug_key for share;
  if not found or (staff='editor' and assigned is distinct from uid)
    then raise exception 'denied' using errcode='42501'; end if;
  if op='save' and expected=0 then
    insert into editorial.episodes(slug,season,episode,draft)
      values(slug_key,split_part(target,'/',2)::integer,split_part(target,'/',3)::integer,'{}')
      on conflict do nothing;
  end if;
  select * into e from editorial.episodes where id=target for update;
  if not found or expected<>e.version then raise exception 'conflict' using errcode='40001'; end if;
  previous:=e.live;
  if op='save' then
    if e.state='review' then raise exception 'conflict'; end if;
    if not coalesce(jsonb_typeof(b)='object' and octet_length(b::text)<16000
      and length(trim(b->>'title')) between 1 and 140 and length(trim(b->>'name')) between 1 and 140
      and (b->>'year') ~ '^(19|20)[0-9]{2}$' and b->>'quarter' in ('Xuân','Hạ','Thu','Đông'),false)
      then raise exception 'invalid'; end if;
    if nullif(b->>'asset','') is not null then
      select * into a from editorial.assets where id=b->>'asset' and enabled;
      if not found or (a.owner_id is distinct from uid and
        e.draft->>'asset' is distinct from a.id and not exists (
          select 1 from editorial.releases where item=target and asset=a.id))
        then raise exception 'source'; end if;
    end if;
    e.state:='draft'; e.draft:=b;
  elsif op='submit' then
    if e.state<>'draft' then raise exception 'conflict'; end if;
    perform editorial.check_release(e.draft);
    e.state:='review'; e.feedback:=null;
  elsif op='return' then
    if e.state<>'review' then raise exception 'conflict'; end if;
    e.feedback:=trim(cmd->>'feedback');
    if coalesce(length(e.feedback),0) not between 1 and 500 then raise exception 'feedback'; end if;
    e.state:='draft';
  elsif op='publish' then
    if e.state<>'review' then raise exception 'conflict'; end if;
    expiry:=editorial.check_release(e.draft);
    e.live:=e.version+1;
    insert into editorial.releases(item,rev,body,asset,expires)
      values(target,e.live,e.draft,e.draft->>'asset',expiry);
    e.state:='idle'; e.draft:=null;
  elsif op='hide' then
    if e.live is null then raise exception 'conflict'; end if;
    e.live:=null;
  elsif op='rollback' then
    selected:=(cmd->>'rev')::integer;
    select body into b from editorial.releases where item=target and rev=selected;
    if not found or selected=e.live then raise exception 'revision'; end if;
    perform editorial.check_release(b);
    e.live:=selected;
  end if;
  -- Keep free text (including return notes) out of the audit trail.
  if op in ('hide','return','rollback') then
    if why is null or why not in ('rights','quality','metadata','correction') then raise exception 'reason'; end if;
  else why:=null; end if;
  update editorial.episodes set version=e.version+1,state=e.state,draft=e.draft,
    feedback=e.feedback,live=e.live,changed_at=clock_timestamp() where id=target;
  insert into editorial.events(item,actor,action,version,before_rev,after_rev,reason)
    values(target,uid,op,e.version+1,previous,e.live,why);
  return jsonb_build_object('version',e.version+1);
end $$;
revoke all on all functions in schema editorial from public, anon, authenticated;
grant usage on schema editorial to anon, authenticated;
grant execute on function editorial.dispatch(jsonb) to anon, authenticated;
create function public.editorial_action(cmd jsonb) returns jsonb
language sql security invoker set search_path='' as $$ select editorial.dispatch(cmd) $$;
revoke all on function public.editorial_action(jsonb) from public;
grant execute on function public.editorial_action(jsonb) to anon, authenticated;
