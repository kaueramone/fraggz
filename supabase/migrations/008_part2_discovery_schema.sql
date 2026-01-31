-- Enable pg_trgm for fuzzy search
create extension if not exists pg_trgm;

-- 1. Search Optimizations
-- Add indexes for efficient fuzzy searching on profiles and posts
create index if not exists profiles_nickname_trgm_idx on profiles using gin (nickname gin_trgm_ops);
create index if not exists posts_content_trgm_idx on posts using gin (content gin_trgm_ops);


-- 2. Pinned Posts
alter table posts 
add column if not exists is_pinned boolean default false,
add column if not exists pinned_at timestamp with time zone;

-- 3. Achievements System Updates
-- The 'achievements' table was created in 004_mvp_plus_schema.sql with 'slug' and 'icon'.
-- We will use those columns.

-- Ensure we have the policies set up correctly if they weren't before
-- RLS for Achievements
alter table achievements enable row level security;
alter table user_achievements enable row level security;

-- Everyone can read achievements
drop policy if exists "Achievements are viewable by everyone" on achievements;
create policy "Achievements are viewable by everyone" 
on achievements for select using (true);

-- Everyone can read user achievements
drop policy if exists "User achievements are viewable by everyone" on user_achievements;
create policy "User achievements are viewable by everyone" 
on user_achievements for select using (true);

-- Enable users to insert their own achievements (for MVP client-side triggers)
drop policy if exists "Users can check/insert their own achievements" on user_achievements;
create policy "Users can check/insert their own achievements"
on user_achievements
for insert
to authenticated
with check (auth.uid() = user_id);


-- Seed Additional Achievements (using 'slug' and 'icon' to match existing schema)
insert into achievements (slug, name, description, icon, xp_reward)
values 
('social_butterfly', 'Social Butterfly', 'Seguiu 5 pessoas.', '🦋', 50),
('popular', 'Famosinho', 'Recebeu 10 likes em um post.', '⭐', 200),
('dedicated', 'Dedicado', 'Alcançou nível 5.', '🛡️', 500)
on conflict (slug) do nothing;
