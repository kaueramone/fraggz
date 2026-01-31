-- Enable read access for posts table
alter table "public"."posts" enable row level security;

create policy "Posts are viewable by everyone"
on "public"."posts"
as permissive
for select
to public
using (true);

-- Enable read access for comments table
alter table "public"."comments" enable row level security;

create policy "Comments are viewable by everyone"
on "public"."comments"
as permissive
for select
to public
using (true);

-- Enable read access for likes table
alter table "public"."likes" enable row level security;

create policy "Likes are viewable by everyone"
on "public"."likes"
as permissive
for select
to public
using (true);

-- Enable read access for profiles table (already done but reinforcing)
create policy "Profiles are viewable by everyone"
on "public"."profiles"
as permissive
for select
to public
using (true);
