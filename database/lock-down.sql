-- Closes the database to the public key. Only the server (service_role) keeps access.
-- Safe to run more than once. It changes access rules only and deletes no player data.
BEGIN;

DROP POLICY IF EXISTS "Public read access to Users" ON "Users";
DROP POLICY IF EXISTS "Users can insert own profile" ON "Users";
DROP POLICY IF EXISTS "Users can update own profile" ON "Users";
DROP POLICY IF EXISTS "Users can view own scores" ON "GameScores";
DROP POLICY IF EXISTS "Users can insert own scores" ON "GameScores";
DROP POLICY IF EXISTS "Users can update own scores" ON "GameScores";
DROP POLICY IF EXISTS "Users can view own sessions" ON "GameSessions";
DROP POLICY IF EXISTS "Users can insert own sessions" ON "GameSessions";
DROP POLICY IF EXISTS "Public read access to Words" ON "Words";

-- Covers the views too: they skip row level security.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION get_random_words(TEXT, INT) FROM PUBLIC, anon, authenticated;

-- Tables made later start closed as well.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;

GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON "Users", "GameScores", "GameSessions", "Words" TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON FUNCTION get_random_words(TEXT, INT) TO service_role;

COMMIT;
