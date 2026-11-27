-- The public Blog: posts written in the Lab editor, and a storage bucket for their images.
-- Run AFTER 20261029120000_accounts.sql and 20261030120000_lab.sql (it uses lab_role()).
-- Run once in the Supabase dashboard: SQL Editor → New query → paste this file → Run.
-- Safe to run again.

-- ---------------------------------------------------------------------------
-- blog_posts: anyone may read published posts; only the owner may write.
-- ---------------------------------------------------------------------------
create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid default auth.uid() references auth.users (id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  excerpt text not null default '' check (char_length(excerpt) <= 400),
  body text not null default '',
  cover_image_url text,
  category text check (category is null or char_length(category) <= 60),
  tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- For posts imported from elsewhere later (the original address). Empty for posts written here.
  source_url text,
  -- Worked out on every save (see the trigger below), about 200 words a minute.
  reading_minutes integer not null default 1
);

create index if not exists blog_posts_published_idx on public.blog_posts (status, published_at desc);

-- On every save: reading time, updated_at, and the publish date the first time it's published.
create or replace function public.blog_posts_before_save()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  words integer;
begin
  words := case
    when btrim(new.body) = '' then 0
    else coalesce(array_length(regexp_split_to_array(btrim(new.body), '\s+'), 1), 0)
  end;
  new.reading_minutes := greatest(1, ceil(words / 200.0)::integer);
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists blog_posts_before_save on public.blog_posts;
create trigger blog_posts_before_save
  before insert or update on public.blog_posts
  for each row execute function public.blog_posts_before_save();

alter table public.blog_posts enable row level security;

drop policy if exists "Anyone reads published posts" on public.blog_posts;
create policy "Anyone reads published posts"
  on public.blog_posts for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "Owner reads all posts" on public.blog_posts;
create policy "Owner reads all posts"
  on public.blog_posts for select
  to authenticated
  using (public.lab_role() = 'owner');

drop policy if exists "Owner adds posts" on public.blog_posts;
create policy "Owner adds posts"
  on public.blog_posts for insert
  to authenticated
  with check (public.lab_role() = 'owner');

drop policy if exists "Owner edits posts" on public.blog_posts;
create policy "Owner edits posts"
  on public.blog_posts for update
  to authenticated
  using (public.lab_role() = 'owner')
  with check (public.lab_role() = 'owner');

drop policy if exists "Owner deletes posts" on public.blog_posts;
create policy "Owner deletes posts"
  on public.blog_posts for delete
  to authenticated
  using (public.lab_role() = 'owner');

revoke all on public.blog_posts from anon, authenticated;
grant select on public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_posts to authenticated;

-- ---------------------------------------------------------------------------
-- Storage bucket "blog": cover images and pictures in posts.
-- Public read (anyone with the link can see an image); only the owner can upload,
-- replace or delete. Images only, 5 MB each at most.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('blog', 'blog', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Blog images: owner reads the list" on storage.objects;
create policy "Blog images: owner reads the list"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'blog' and public.lab_role() = 'owner');

drop policy if exists "Blog images: owner uploads" on storage.objects;
create policy "Blog images: owner uploads"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'blog' and public.lab_role() = 'owner');

drop policy if exists "Blog images: owner replaces" on storage.objects;
create policy "Blog images: owner replaces"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'blog' and public.lab_role() = 'owner')
  with check (bucket_id = 'blog' and public.lab_role() = 'owner');

drop policy if exists "Blog images: owner deletes" on storage.objects;
create policy "Blog images: owner deletes"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'blog' and public.lab_role() = 'owner');
