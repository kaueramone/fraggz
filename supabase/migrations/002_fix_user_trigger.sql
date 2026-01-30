-- FIX: Corrige o trigger de criação de perfil
-- Execute este código no SQL Editor do Supabase

-- 1. Remove a constraint UNIQUE do nickname (permite NULL duplicados)
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_nickname_key;

-- 2. Cria uma constraint que permite NULL mas não duplicados não-nulos
CREATE UNIQUE INDEX IF NOT EXISTS profiles_nickname_unique ON profiles (nickname) WHERE nickname IS NOT NULL;

-- 3. Atualiza a função do trigger para usar SET ROLE
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, nickname)
    VALUES (NEW.id, NEW.raw_user_meta_data->>'nickname')
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        -- Log error but don't fail user creation
        RAISE WARNING 'Could not create profile for user %: %', NEW.id, SQLERRM;
        RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Recria o trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- 5. Garante que a service_role pode inserir profiles
GRANT INSERT ON profiles TO service_role;
GRANT USAGE ON SCHEMA public TO service_role;
