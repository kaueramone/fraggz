-- 1. Ensure profiles are publicly viewable (Crucial for Feed inner joins)
drop policy if exists "Profiles are viewable by everyone" on "public"."profiles";
create policy "Profiles are viewable by everyone" 
on "public"."profiles" 
for select 
to public 
using (true);

-- 2. Ensure explicit Foreign Key exists (Supabase sometimes needs this for auto-detection in client)
-- This tries to add it only if it doesn't exist. 
-- Since we can't do IF NOT EXISTS for constraint easily in simple SQL block without PL/PGSQL, 
-- we will drop it first if it exists to be safe and recreate it.
alter table "public"."posts" drop constraint if exists "posts_user_id_fkey";
alter table "public"."posts" add constraint "posts_user_id_fkey" 
   foreign key ("user_id") references "public"."profiles"("id") 
   on delete cascade;

-- 3. Grant permissions to generic roles (anon, authenticated)
grant select on table "public"."posts" to anon, authenticated;
grant select on table "public"."profiles" to anon, authenticated;
grant select on table "public"."comments" to anon, authenticated;
