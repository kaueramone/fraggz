-- =========================================
-- FRAGGZ MVP+ DATABASE SCHEMA
-- Execute in Supabase SQL Editor
-- =========================================

-- 1. FOLLOWS SYSTEM
CREATE TABLE IF NOT EXISTS follows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    follower_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    following_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(follower_id, following_id),
    CHECK(follower_id != following_id)
);

CREATE INDEX IF NOT EXISTS idx_follows_follower ON follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following ON follows(following_id);

-- Add counters to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS followers_count INTEGER DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS following_count INTEGER DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS pinned_post_id UUID REFERENCES posts(id) ON DELETE SET NULL;

-- 2. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    actor_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    reference_id UUID,
    reference_type TEXT,
    message TEXT,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC);

-- 3. TAGS SYSTEM
CREATE TABLE IF NOT EXISTS tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL,
    icon TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    tag_id UUID REFERENCES tags(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_user_tags_user ON user_tags(user_id);
CREATE INDEX IF NOT EXISTS idx_user_tags_tag ON user_tags(tag_id);

-- Insert default tags
INSERT INTO tags (name, category, icon) VALUES
    ('FPS', 'genre', '🎯'),
    ('RPG', 'genre', '⚔️'),
    ('MOBA', 'genre', '🏰'),
    ('Battle Royale', 'genre', '🪂'),
    ('Estratégia', 'genre', '♟️'),
    ('Racing', 'genre', '🏎️'),
    ('Sports', 'genre', '⚽'),
    ('Survival', 'genre', '🏕️'),
    ('Horror', 'genre', '👻'),
    ('Indie', 'genre', '🎨'),
    ('Streamer', 'role', '📺'),
    ('Pro Player', 'role', '🏆'),
    ('Content Creator', 'role', '🎬'),
    ('Dev', 'role', '💻'),
    ('Editor', 'role', '🎞️'),
    ('Artista 3D', 'role', '🎨'),
    ('Designer', 'role', '🖌️'),
    ('Coach', 'role', '📋'),
    ('Casual', 'style', '😎'),
    ('Competitivo', 'style', '🔥'),
    ('Solo', 'style', '🐺'),
    ('Squad', 'style', '👥'),
    ('Noturno', 'style', '🌙'),
    ('Weekend Only', 'style', '📅')
ON CONFLICT (name) DO NOTHING;

-- 4. ACHIEVEMENTS
CREATE TABLE IF NOT EXISTS achievements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT NOT NULL,
    xp_reward INTEGER DEFAULT 50,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_achievements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    achievement_id UUID REFERENCES achievements(id) ON DELETE CASCADE,
    unlocked_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, achievement_id)
);

CREATE INDEX IF NOT EXISTS idx_user_achievements_user ON user_achievements(user_id);

-- Insert default achievements
INSERT INTO achievements (slug, name, description, icon, xp_reward) VALUES
    ('first_post', 'Primeira Voz', 'Criou seu primeiro post', '📝', 50),
    ('first_follower', 'Influenciador', 'Conseguiu seu primeiro seguidor', '👥', 50),
    ('first_recommendation', 'Recomendado', 'Recebeu primeira recomendação', '⭐', 75),
    ('complete_profile', 'Perfil Completo', 'Completou todas as informações do perfil', '✅', 100),
    ('steam_connected', 'Gamer Verificado', 'Conectou conta Steam', '🎮', 100),
    ('social_hub', 'Hub Social', 'Adicionou 3+ redes sociais', '🔗', 50),
    ('team_player', 'Team Player', 'Postou 5+ buscas por duo/squad', '👥', 75),
    ('veteran', 'Veterano', 'Alcançou nível 10', '🏅', 200),
    ('legend', 'Lendário', 'Alcançou nível 50', '🏆', 500)
ON CONFLICT (slug) DO NOTHING;

-- 5. SOCIAL LINKS
CREATE TABLE IF NOT EXISTS user_social_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    platform TEXT NOT NULL,
    url TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, platform)
);

CREATE INDEX IF NOT EXISTS idx_social_links_user ON user_social_links(user_id);

-- 6. REPORTS
CREATE TABLE IF NOT EXISTS reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    reported_type TEXT NOT NULL,
    reported_id UUID NOT NULL,
    reason TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT now(),
    reviewed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status, created_at DESC);

-- =========================================
-- ROW LEVEL SECURITY POLICIES
-- =========================================

-- FOLLOWS
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view follows" ON follows;
DROP POLICY IF EXISTS "Users can follow" ON follows;
DROP POLICY IF EXISTS "Users can unfollow" ON follows;
CREATE POLICY "Anyone can view follows" ON follows FOR SELECT USING (true);
CREATE POLICY "Users can follow" ON follows FOR INSERT WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "Users can unfollow" ON follows FOR DELETE USING (auth.uid() = follower_id);

-- NOTIFICATIONS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users view own notifications" ON notifications;
DROP POLICY IF EXISTS "Users update own notifications" ON notifications;
DROP POLICY IF EXISTS "System can insert notifications" ON notifications;
CREATE POLICY "Users view own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users update own notifications" ON notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "System can insert notifications" ON notifications FOR INSERT WITH CHECK (true);

-- TAGS
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view tags" ON tags;
CREATE POLICY "Anyone can view tags" ON tags FOR SELECT USING (true);

-- USER_TAGS
ALTER TABLE user_tags ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view user tags" ON user_tags;
DROP POLICY IF EXISTS "Users manage own tags" ON user_tags;
CREATE POLICY "Anyone can view user tags" ON user_tags FOR SELECT USING (true);
CREATE POLICY "Users manage own tags" ON user_tags FOR ALL USING (auth.uid() = user_id);

-- ACHIEVEMENTS
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view achievements" ON achievements;
CREATE POLICY "Anyone can view achievements" ON achievements FOR SELECT USING (true);

-- USER_ACHIEVEMENTS
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view user achievements" ON user_achievements;
DROP POLICY IF EXISTS "System can grant achievements" ON user_achievements;
CREATE POLICY "Anyone can view user achievements" ON user_achievements FOR SELECT USING (true);
CREATE POLICY "System can grant achievements" ON user_achievements FOR INSERT WITH CHECK (true);

-- SOCIAL_LINKS
ALTER TABLE user_social_links ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view social links" ON user_social_links;
DROP POLICY IF EXISTS "Users manage own links" ON user_social_links;
CREATE POLICY "Anyone can view social links" ON user_social_links FOR SELECT USING (true);
CREATE POLICY "Users manage own links" ON user_social_links FOR ALL USING (auth.uid() = user_id);

-- REPORTS
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can create reports" ON reports;
DROP POLICY IF EXISTS "Users view own reports" ON reports;
CREATE POLICY "Users can create reports" ON reports FOR INSERT WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "Users view own reports" ON reports FOR SELECT USING (auth.uid() = reporter_id);

-- =========================================
-- TRIGGERS FOR COUNTERS
-- =========================================

CREATE OR REPLACE FUNCTION update_follow_counts()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE profiles SET followers_count = followers_count + 1 WHERE id = NEW.following_id;
        UPDATE profiles SET following_count = following_count + 1 WHERE id = NEW.follower_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE profiles SET followers_count = GREATEST(0, followers_count - 1) WHERE id = OLD.following_id;
        UPDATE profiles SET following_count = GREATEST(0, following_count - 1) WHERE id = OLD.follower_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_follow_change ON follows;
CREATE TRIGGER on_follow_change
    AFTER INSERT OR DELETE ON follows
    FOR EACH ROW EXECUTE FUNCTION update_follow_counts();

-- =========================================
-- NOTIFICATION TRIGGERS
-- =========================================

CREATE OR REPLACE FUNCTION notify_on_follow()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO notifications (user_id, type, actor_id, message)
    VALUES (NEW.following_id, 'follow', NEW.follower_id, 'começou a te seguir');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_new_follow ON follows;
CREATE TRIGGER on_new_follow
    AFTER INSERT ON follows
    FOR EACH ROW EXECUTE FUNCTION notify_on_follow();
