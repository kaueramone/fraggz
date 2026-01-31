-- Drop existing policies to avoid conflict
drop policy if exists "Posts are viewable by everyone" on "public"."posts";
drop policy if exists "Comments are viewable by everyone" on "public"."comments";
drop policy if exists "Likes are viewable by everyone" on "public"."likes";

-- Re-enable RLS just in case
alter table "public"."posts" enable row level security;
alter table "public"."comments" enable row level security;
alter table "public"."likes" enable row level security;

-- Create policies again
create policy "Posts are viewable by everyone"
on "public"."posts"
as permissive
for select
to public
using (true);

create policy "Comments are viewable by everyone"
on "public"."comments"
as permissive
for select
to public
using (true);

create policy "Likes are viewable by everyone"
on "public"."likes"
as permissive
for select
to public
using (true);
