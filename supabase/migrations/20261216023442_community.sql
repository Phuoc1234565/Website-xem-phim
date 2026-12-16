-- Only this RPC reads discussion data. The gateway comes from Next, never a client claim.
create table editorial.comments (
  id bigint generated always as identity primary key,
  item text not null,
  rev integer not null,
  author uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 800),
  spoiler boolean not null,
  created_at timestamptz not null default statement_timestamp(),
  hidden boolean not null default false,
  foreign key (item, rev) references editorial.releases(item, rev)
);
create index comments_release on editorial.comments(item, rev, id desc);
create index comments_author on editorial.comments(author);

create table editorial.comment_reports (
  comment_id bigint references editorial.comments(id) on delete cascade,
  reporter uuid references auth.users(id) on delete cascade,
  primary key (comment_id, reporter)
);
create index comment_reports_reporter on editorial.comment_reports(reporter);

-- Keep at most five digests per author, even if they immediately delete their posts.
create table editorial.comment_submissions (
  author uuid references auth.users(id) on delete cascade,
  fingerprint bytea not null,
  submitted_at timestamptz not null default clock_timestamp(),
  primary key (author, fingerprint)
);
alter table editorial.comments enable row level security;
alter table editorial.comment_reports enable row level security;
alter table editorial.comment_submissions enable row level security;
revoke all on editorial.comments, editorial.comment_reports, editorial.comment_submissions
  from public, anon, authenticated;
revoke all on sequence editorial.comments_id_seq from public, anon, authenticated;

create function editorial.community(cmd jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  viewer uuid := auth.uid();
  op text := cmd->>'action';
  film text := cmd->>'slug';
  target text := cmd->>'item';
  entry editorial.comments;
  release_row editorial.visible;
  seen text[] := '{}';
  items jsonb;
  cursor_id bigint;
  input_id text;
  content text;
  marked boolean;
  digest_key bytea;
  fields text[];
begin
  if not exists (select 1 from editorial.gateway
      where digest = sha256(convert_to(cmd->>'gateway', 'UTF8'))) then
    raise exception 'denied' using errcode = '42501';
  end if;
  fields := case op
    when 'list' then array['slug','before']
    when 'queue' then array['before']
    when 'create' then array['item','body','spoiler']
    when 'edit' then array['id','body']
    when 'delete' then array['id']
    when 'report' then array['id']
    when 'hide' then array['id']
  end;
  if fields is null or (cmd - 'action' - 'gateway' - fields) <> '{}'::jsonb then
    raise exception 'invalid';
  end if;
  if viewer is null and op <> 'list' then
    raise exception 'denied' using errcode = '42501';
  end if;
  if op in ('queue','hide') then
    perform 1 from editorial.staff_roles where actor = viewer and kind = 'admin' for share;
    if not found then raise exception 'denied' using errcode = '42501'; end if;
  end if;
  if cmd ? 'before' or op in ('edit','delete','report','hide') then
    input_id := case when cmd ? 'before' then 'before' else 'id' end;
    if jsonb_typeof(cmd->input_id) is distinct from 'string'
       or cmd->>input_id !~ '^[1-9][0-9]{0,18}$' then raise exception 'invalid'; end if;
    begin
      cursor_id := (cmd->>input_id)::bigint;
    exception when numeric_value_out_of_range then raise exception 'invalid';
    end;
  end if;

  if op = 'list' then
    if jsonb_typeof(cmd->'slug') is distinct from 'string' or film !~ '^[a-z0-9-]{1,100}$' then raise exception 'invalid'; end if;
    select coalesce(array_agg(v.id order by v.season,v.episode)
           filter (where w.completed_at is not null and w.duration_seconds > 0
             and w.position_seconds >= w.duration_seconds - 0.5), '{}') into seen
      from editorial.visible v
      left join public.watch_progress w on w.user_id = viewer and w.title_slug = v.slug
        and w.season_number = v.season and w.episode_number = v.episode
      where v.slug = film
      having count(*) > 0;
    if not found then raise exception 'missing'; end if;
  end if;

  if op in ('list','queue') then
    -- Filter before pagination and projection. Only the moderation queue may read
    -- reported spoilers without a completion, even when the viewer is an admin.
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id::text, 'item', c.item, 'body', c.body, 'spoiler', c.spoiler,
      'mine', coalesce(c.author = viewer, false), 'createdAt', c.created_at
    ) || case when op = 'queue' then jsonb_build_object('reports',
      (select count(*) from editorial.comment_reports r where r.comment_id = c.id))
      else '{}'::jsonb end order by c.id desc), '[]') into items
    from (
      select m.id, m.item, m.body, m.spoiler, m.author, m.created_at
      from editorial.comments m
      join editorial.visible v on (v.id, v.rev) = (m.item, m.rev)
      where not m.hidden and (cursor_id is null or m.id < cursor_id)
        and case when op = 'queue' then
          exists (select 1 from editorial.comment_reports r where r.comment_id = m.id)
        else v.slug = film and (not m.spoiler or m.item = any(seen)) end
      order by m.id desc limit 21
    ) c;
    return jsonb_build_object(
      'items', items - 20,
      'next', case when jsonb_array_length(items) > 20 then items->19->>'id' end,
      'canPost', viewer is not null and op = 'list', 'watched', seen
    );
  end if;

  if op in ('create','edit') then
    content := regexp_replace(cmd->>'body', '^[[:space:]]+|[[:space:]]+$', '', 'g');
    if jsonb_typeof(cmd->'body') is distinct from 'string'
       or char_length(content) not between 1 and 800
       or content ~* '[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+'
       or content ~* 'bearer[[:space:]]+[^[:space:]]+|eyJ[[:alnum:]_-]+[.][[:alnum:]_-]+[.][[:alnum:]_-]+'
       or content ~* 'sb_(secret|publishable)_|(access_token|refresh_token|[?&]token)["[:space:]]*[:=]'
    then raise exception 'invalid'; end if;
  end if;
  if op = 'create' then
    if jsonb_typeof(cmd->'spoiler') is distinct from 'boolean'
       or jsonb_typeof(cmd->'item') is distinct from 'string'
       or target !~ '^[a-z0-9-]{1,100}/[1-9][0-9]{0,2}/[1-9][0-9]{0,4}$'
      then raise exception 'invalid'; end if;
    marked := (cmd->>'spoiler')::boolean;
  else
    select * into entry from editorial.comments where id = cursor_id and not hidden for update;
    if not found then raise exception 'missing'; end if;
    if (op in ('edit','delete') and entry.author <> viewer)
       or (op = 'report' and entry.author = viewer) then
      raise exception 'denied' using errcode = '42501';
    end if;
    target := entry.item;
    marked := entry.spoiler;
  end if;

  select * into release_row from editorial.visible
    where id = target and (op = 'create' or rev = entry.rev) for share;
  if not found then raise exception 'missing'; end if;
  if marked and op <> 'hide' and not exists (
    select 1 from public.watch_progress w
    where w.user_id = viewer and w.title_slug = release_row.slug
      and w.season_number = release_row.season and w.episode_number = release_row.episode
      and w.completed_at is not null and w.duration_seconds > 0
      and w.position_seconds >= w.duration_seconds - 0.5
  ) then raise exception 'spoiler'; end if;

  if op = 'create' then
    perform pg_advisory_xact_lock(hashtextextended('comment:' || viewer::text, 0));
    delete from editorial.comment_submissions where author = viewer
      and submitted_at <= clock_timestamp() - interval '60 seconds';
    digest_key := sha256(convert_to(target || ':' ||
      lower(regexp_replace(content, '[[:space:]]+', ' ', 'g')), 'UTF8'));
    if exists (select 1 from editorial.comment_submissions
      where author = viewer and fingerprint = digest_key) then raise exception 'duplicate'; end if;
    if (select count(*) from editorial.comment_submissions where author = viewer) >= 5
      then raise exception 'rate'; end if;
    insert into editorial.comment_submissions(author, fingerprint) values (viewer, digest_key);
    insert into editorial.comments(item, rev, author, body, spoiler)
      values (target, release_row.rev, viewer, content, marked);
  elsif op = 'edit' then
    update editorial.comments set body = content where id = entry.id;
  elsif op = 'delete' then
    delete from editorial.comments where id = entry.id;
  elsif op = 'report' then
    insert into editorial.comment_reports(comment_id, reporter) values (entry.id, viewer)
      on conflict do nothing;
    if not found then raise exception 'duplicate'; end if;
  elsif op = 'hide' then
    update editorial.comments set hidden = true where id = entry.id;
  end if;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function editorial.community(jsonb) from public, anon, authenticated;
grant execute on function editorial.community(jsonb) to anon, authenticated;

create function public.community_action(cmd jsonb) returns jsonb
language sql security invoker set search_path = '' as $$ select editorial.community(cmd) $$;
revoke all on function public.community_action(jsonb) from public, anon, authenticated;
grant execute on function public.community_action(jsonb) to anon, authenticated;
