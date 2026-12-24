-- The furthest station (1-6 = A1-C2) each account has reached, per mode and style.
-- Run once in the Supabase SQL editor. Safe to run again.
CREATE TABLE IF NOT EXISTS "ReachedLevels" (
    user_id UUID NOT NULL REFERENCES "Users"(id) ON DELETE CASCADE,
    game_mode VARCHAR(20) NOT NULL CHECK (game_mode IN ('echo', 'memory', 'typing')),
    game_style VARCHAR(20) NOT NULL CHECK (game_style IN ('practice', 'challenge')),
    level SMALLINT NOT NULL CHECK (level BETWEEN 1 AND 6),
    PRIMARY KEY (user_id, game_mode, game_style)
);

-- Only the server (service_role) may read or write it.
ALTER TABLE "ReachedLevels" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "ReachedLevels" FROM anon, authenticated;
GRANT ALL ON "ReachedLevels" TO service_role;
