create table public.saved_titles (
  user_id uuid not null references auth.users(id) on delete cascade,
  title_slug text not null check (title_slug ~ '^[a-z0-9][a-z0-9-]{0,127}$'),
  saved boolean not null,
  updated_at timestamptz not null check (isfinite(updated_at)),
  change_id uuid not null,
  primary key(user_id,title_slug)
);

create table public.watch_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  title_slug text not null check (title_slug ~ '^[a-z0-9][a-z0-9-]{0,127}$'),
  season_number integer not null check (season_number > 0),
  episode_number integer not null check (episode_number > 0),
  duration_seconds double precision not null check (duration_seconds > 0 and duration_seconds < 'Infinity'),
  position_seconds double precision not null check (position_seconds >= 0 and position_seconds <= duration_seconds),
  completed_at timestamptz check (completed_at is null or isfinite(completed_at)),
  updated_at timestamptz not null check (isfinite(updated_at)),
  change_id uuid not null,
  primary key(user_id,title_slug,season_number,episode_number)
);

-- ON CONFLICT locks the existing row before this trigger compares versions.
create function public.library_keep_newer() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if (new.updated_at, new.change_id) <= (old.updated_at, old.change_id) then
    return null;
  end if;
  return new;
end;
$$;
revoke all on function public.library_keep_newer() from public, anon, authenticated;

alter table public.saved_titles enable row level security;
revoke all on public.saved_titles from public, anon, authenticated;
grant select, insert, update on public.saved_titles to authenticated;
create policy read_own on public.saved_titles for select to authenticated using ((select auth.uid()) = user_id);
create policy insert_own on public.saved_titles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy update_own on public.saved_titles for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- Unsave is a versioned tombstone. Direct DELETE is intentionally not granted.
create trigger keep_newer before update on public.saved_titles
  for each row execute function public.library_keep_newer();

alter table public.watch_progress enable row level security;
revoke all on public.watch_progress from public, anon, authenticated;
grant select, insert, update on public.watch_progress to authenticated;
create policy read_own on public.watch_progress for select to authenticated using ((select auth.uid()) = user_id);
create policy insert_own on public.watch_progress for insert to authenticated with check ((select auth.uid()) = user_id);
create policy update_own on public.watch_progress for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- Unsave is a versioned tombstone. Direct DELETE is intentionally not granted.
create trigger keep_newer before update on public.watch_progress
  for each row execute function public.library_keep_newer();
