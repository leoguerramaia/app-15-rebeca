-- Staged with the server-side API refactor. Do not apply before that refactor is deployed.
-- The browser must stop querying these tables directly before RLS is enabled.
ALTER TABLE public.guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_users ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.guests FROM anon, authenticated;
REVOKE ALL ON TABLE public.system_users FROM anon, authenticated;

-- The server-only API uses the Supabase service role; never expose its key to the browser.
GRANT ALL PRIVILEGES ON TABLE public.guests TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.system_users TO service_role;

-- Passwords are migrated to scrypt hashes by the authenticated server login endpoint.
ALTER TABLE public.system_users
  ADD COLUMN IF NOT EXISTS password_hash text;

ALTER TABLE public.system_users
  ALTER COLUMN password DROP NOT NULL;
