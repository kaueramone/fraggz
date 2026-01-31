-- Allow users to delete their own posts
create policy "Users can delete their own posts"
on "public"."posts"
for delete
to authenticated
using (auth.uid() = user_id);

-- Allow users to delete their own comments
create policy "Users can delete their own comments"
on "public"."comments"
for delete
to authenticated
using (auth.uid() = user_id);
