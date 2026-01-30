-- FRAGGZ MVP Database Schema
-- Run this in the Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- PROFILES TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nickname TEXT UNIQUE,
    bio TEXT,
    avatar_url TEXT,
    platform TEXT CHECK (platform IN ('PC', 'PlayStation', 'Xbox')),
    favorite_games TEXT[] DEFAULT '{}',
    xp INTEGER DEFAULT 0,
    level INTEGER DEFAULT 0,
    steam_id TEXT,
    recommendations_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- POSTS TABLE (Social Feed)
-- =============================================
CREATE TABLE IF NOT EXISTS posts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    link_url TEXT,
    link_type TEXT CHECK (link_type IN ('youtube', 'twitch')),
    likes_count INTEGER DEFAULT 0,
    comments_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_posts_user_id ON posts(user_id);
CREATE INDEX idx_posts_created_at ON posts(created_at DESC);

-- =============================================
-- DUO POSTS TABLE (Duo/Squad Finder)
-- =============================================
CREATE TABLE IF NOT EXISTS duo_posts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    game TEXT NOT NULL,
    match_type TEXT NOT NULL CHECK (match_type IN ('casual', 'ranked')),
    schedule TEXT NOT NULL,
    has_mic BOOLEAN DEFAULT false,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    comments_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_duo_posts_user_id ON duo_posts(user_id);
CREATE INDEX idx_duo_posts_game ON duo_posts(game);
CREATE INDEX idx_duo_posts_active ON duo_posts(is_active) WHERE is_active = true;

-- =============================================
-- COMMENTS TABLE (for Posts)
-- =============================================
CREATE TABLE IF NOT EXISTS comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_comments_post_id ON comments(post_id);

-- =============================================
-- DUO COMMENTS TABLE (for Duo Posts)
-- =============================================
CREATE TABLE IF NOT EXISTS duo_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    duo_post_id UUID NOT NULL REFERENCES duo_posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_duo_comments_duo_post_id ON duo_comments(duo_post_id);

-- =============================================
-- LIKES TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS likes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(post_id, user_id)
);

CREATE INDEX idx_likes_post_id ON likes(post_id);
CREATE INDEX idx_likes_user_id ON likes(user_id);

-- =============================================
-- RECOMMENDATIONS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS recommendations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    from_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    to_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    reason TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    -- Prevent self-recommendation
    CONSTRAINT no_self_recommendation CHECK (from_user_id != to_user_id),
    -- One recommendation per pair per day (anti-spam)
    UNIQUE(from_user_id, to_user_id)
);

CREATE INDEX idx_recommendations_to_user ON recommendations(to_user_id);

-- =============================================
-- STEAM GAMES TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS steam_games (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    app_id TEXT NOT NULL,
    name TEXT NOT NULL,
    img_url TEXT,
    playtime_hours INTEGER DEFAULT 0,
    synced_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, app_id)
);

CREATE INDEX idx_steam_games_user_id ON steam_games(user_id);

-- =============================================
-- XP TRANSACTIONS TABLE (Audit log)
-- =============================================
CREATE TABLE IF NOT EXISTS xp_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    xp_amount INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_xp_transactions_user_id ON xp_transactions(user_id);

-- =============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE duo_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE duo_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE steam_games ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_transactions ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
CREATE POLICY "Profiles are viewable by everyone" ON profiles
    FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- POSTS POLICIES
CREATE POLICY "Posts are viewable by everyone" ON posts
    FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create posts" ON posts
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own posts" ON posts
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own posts" ON posts
    FOR DELETE USING (auth.uid() = user_id);

-- DUO POSTS POLICIES
CREATE POLICY "Duo posts are viewable by everyone" ON duo_posts
    FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create duo posts" ON duo_posts
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own duo posts" ON duo_posts
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own duo posts" ON duo_posts
    FOR DELETE USING (auth.uid() = user_id);

-- COMMENTS POLICIES
CREATE POLICY "Comments are viewable by everyone" ON comments
    FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create comments" ON comments
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own comments" ON comments
    FOR DELETE USING (auth.uid() = user_id);

-- DUO COMMENTS POLICIES
CREATE POLICY "Duo comments are viewable by everyone" ON duo_comments
    FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create duo comments" ON duo_comments
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own duo comments" ON duo_comments
    FOR DELETE USING (auth.uid() = user_id);

-- LIKES POLICIES
CREATE POLICY "Likes are viewable by everyone" ON likes
    FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create likes" ON likes
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own likes" ON likes
    FOR DELETE USING (auth.uid() = user_id);

-- RECOMMENDATIONS POLICIES
CREATE POLICY "Recommendations are viewable by everyone" ON recommendations
    FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create recommendations" ON recommendations
    FOR INSERT WITH CHECK (auth.uid() = from_user_id);

-- STEAM GAMES POLICIES
CREATE POLICY "Steam games are viewable by everyone" ON steam_games
    FOR SELECT USING (true);

CREATE POLICY "Users can manage own steam games" ON steam_games
    FOR ALL USING (auth.uid() = user_id);

-- XP TRANSACTIONS POLICIES
CREATE POLICY "Users can view own xp transactions" ON xp_transactions
    FOR SELECT USING (auth.uid() = user_id);

-- =============================================
-- TRIGGERS & FUNCTIONS
-- =============================================

-- Function: Create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO profiles (id, nickname)
    VALUES (NEW.id, NEW.raw_user_meta_data->>'nickname');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger: Auto-create profile
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Function: Update likes count on posts
CREATE OR REPLACE FUNCTION update_likes_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE posts SET likes_count = likes_count - 1 WHERE id = OLD.post_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_like_change ON likes;
CREATE TRIGGER on_like_change
    AFTER INSERT OR DELETE ON likes
    FOR EACH ROW EXECUTE FUNCTION update_likes_count();

-- Function: Update comments count on posts
CREATE OR REPLACE FUNCTION update_comments_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE posts SET comments_count = comments_count - 1 WHERE id = OLD.post_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_comment_change ON comments;
CREATE TRIGGER on_comment_change
    AFTER INSERT OR DELETE ON comments
    FOR EACH ROW EXECUTE FUNCTION update_comments_count();

-- Function: Update duo comments count
CREATE OR REPLACE FUNCTION update_duo_comments_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE duo_posts SET comments_count = comments_count + 1 WHERE id = NEW.duo_post_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE duo_posts SET comments_count = comments_count - 1 WHERE id = OLD.duo_post_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_duo_comment_change ON duo_comments;
CREATE TRIGGER on_duo_comment_change
    AFTER INSERT OR DELETE ON duo_comments
    FOR EACH ROW EXECUTE FUNCTION update_duo_comments_count();

-- Function: Update recommendations count
CREATE OR REPLACE FUNCTION update_recommendations_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE profiles SET recommendations_count = recommendations_count + 1 WHERE id = NEW.to_user_id;
        -- Give XP to the recommended user
        UPDATE profiles SET xp = xp + 25, level = FLOOR(SQRT((xp + 25) / 100)) WHERE id = NEW.to_user_id;
        INSERT INTO xp_transactions (user_id, action, xp_amount) VALUES (NEW.to_user_id, 'receive_recommendation', 25);
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE profiles SET recommendations_count = recommendations_count - 1 WHERE id = OLD.to_user_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_recommendation_change ON recommendations;
CREATE TRIGGER on_recommendation_change
    AFTER INSERT OR DELETE ON recommendations
    FOR EACH ROW EXECUTE FUNCTION update_recommendations_count();

-- Function: Add XP on post creation
CREATE OR REPLACE FUNCTION add_xp_on_post()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE profiles SET xp = xp + 10, level = FLOOR(SQRT((xp + 10) / 100)) WHERE id = NEW.user_id;
    INSERT INTO xp_transactions (user_id, action, xp_amount) VALUES (NEW.user_id, 'create_post', 10);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_post_created ON posts;
CREATE TRIGGER on_post_created
    AFTER INSERT ON posts
    FOR EACH ROW EXECUTE FUNCTION add_xp_on_post();

-- Function: Add XP on comment creation
CREATE OR REPLACE FUNCTION add_xp_on_comment()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE profiles SET xp = xp + 5, level = FLOOR(SQRT((xp + 5) / 100)) WHERE id = NEW.user_id;
    INSERT INTO xp_transactions (user_id, action, xp_amount) VALUES (NEW.user_id, 'create_comment', 5);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_comment_created ON comments;
CREATE TRIGGER on_comment_created
    AFTER INSERT ON comments
    FOR EACH ROW EXECUTE FUNCTION add_xp_on_comment();

DROP TRIGGER IF EXISTS on_duo_comment_created ON duo_comments;
CREATE TRIGGER on_duo_comment_created
    AFTER INSERT ON duo_comments
    FOR EACH ROW EXECUTE FUNCTION add_xp_on_comment();

-- Function: Update profile updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_profile_updated ON profiles;
CREATE TRIGGER on_profile_updated
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================
-- STORAGE BUCKET FOR AVATARS
-- =============================================
-- Run in Supabase Storage settings or via SQL:
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Avatar images are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own avatar"
ON storage.objects FOR UPDATE
USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own avatar"
ON storage.objects FOR DELETE
USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
