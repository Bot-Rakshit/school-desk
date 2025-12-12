DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('documents','reminders','notes','chat_sessions','chat_messages','sent_documents','token_usage')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', r.policyname, r.schemaname, r.tablename);
  END LOOP;
END $$;

ALTER TABLE documents DISABLE ROW LEVEL SECURITY;
ALTER TABLE reminders DISABLE ROW LEVEL SECURITY;
ALTER TABLE notes DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE sent_documents DISABLE ROW LEVEL SECURITY;
ALTER TABLE token_usage DISABLE ROW LEVEL SECURITY;

ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_user_id_fkey;
ALTER TABLE reminders DROP CONSTRAINT IF EXISTS reminders_user_id_fkey;
ALTER TABLE notes DROP CONSTRAINT IF EXISTS notes_user_id_fkey;
ALTER TABLE chat_sessions DROP CONSTRAINT IF EXISTS chat_sessions_user_id_fkey;
ALTER TABLE chat_messages DROP CONSTRAINT IF EXISTS chat_messages_user_id_fkey;
ALTER TABLE sent_documents DROP CONSTRAINT IF EXISTS sent_documents_user_id_fkey;
ALTER TABLE token_usage DROP CONSTRAINT IF EXISTS token_usage_user_id_fkey;

ALTER TABLE documents ADD COLUMN IF NOT EXISTS user_id TEXT;
ALTER TABLE reminders ADD COLUMN IF NOT EXISTS user_id TEXT;
ALTER TABLE notes ADD COLUMN IF NOT EXISTS user_id TEXT;
ALTER TABLE chat_sessions ADD COLUMN IF NOT EXISTS user_id TEXT;
ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS user_id TEXT;
ALTER TABLE sent_documents ADD COLUMN IF NOT EXISTS user_id TEXT;
ALTER TABLE token_usage ADD COLUMN IF NOT EXISTS user_id TEXT;

ALTER TABLE documents ALTER COLUMN user_id TYPE TEXT USING user_id::text;
ALTER TABLE reminders ALTER COLUMN user_id TYPE TEXT USING user_id::text;
ALTER TABLE notes ALTER COLUMN user_id TYPE TEXT USING user_id::text;
ALTER TABLE chat_sessions ALTER COLUMN user_id TYPE TEXT USING user_id::text;
ALTER TABLE chat_messages ALTER COLUMN user_id TYPE TEXT USING user_id::text;
ALTER TABLE sent_documents ALTER COLUMN user_id TYPE TEXT USING user_id::text;
ALTER TABLE token_usage ALTER COLUMN user_id TYPE TEXT USING user_id::text;

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE sent_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE token_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own documents" ON documents;
DROP POLICY IF EXISTS "Users can insert own documents" ON documents;
DROP POLICY IF EXISTS "Users can update own documents" ON documents;
DROP POLICY IF EXISTS "Users can delete own documents" ON documents;
DROP POLICY IF EXISTS "Allow all on documents" ON documents;
CREATE POLICY "Allow all on documents" ON documents FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own reminders" ON reminders;
DROP POLICY IF EXISTS "Users can insert own reminders" ON reminders;
DROP POLICY IF EXISTS "Users can update own reminders" ON reminders;
DROP POLICY IF EXISTS "Users can delete own reminders" ON reminders;
DROP POLICY IF EXISTS "Allow all on reminders" ON reminders;
CREATE POLICY "Allow all on reminders" ON reminders FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own notes" ON notes;
DROP POLICY IF EXISTS "Users can insert own notes" ON notes;
DROP POLICY IF EXISTS "Users can update own notes" ON notes;
DROP POLICY IF EXISTS "Users can delete own notes" ON notes;
DROP POLICY IF EXISTS "Allow all on notes" ON notes;
CREATE POLICY "Allow all on notes" ON notes FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own chat_sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Users can insert own chat_sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Users can update own chat_sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Users can delete own chat_sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Allow all on chat_sessions" ON chat_sessions;
CREATE POLICY "Allow all on chat_sessions" ON chat_sessions FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own chat_messages" ON chat_messages;
DROP POLICY IF EXISTS "Users can insert own chat_messages" ON chat_messages;
DROP POLICY IF EXISTS "Allow all on chat_messages" ON chat_messages;
CREATE POLICY "Allow all on chat_messages" ON chat_messages FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own sent_documents" ON sent_documents;
DROP POLICY IF EXISTS "Users can insert own sent_documents" ON sent_documents;
DROP POLICY IF EXISTS "Users can update own sent_documents" ON sent_documents;
DROP POLICY IF EXISTS "Users can delete own sent_documents" ON sent_documents;
DROP POLICY IF EXISTS "Allow all on sent_documents" ON sent_documents;
CREATE POLICY "Allow all on sent_documents" ON sent_documents FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own token_usage" ON token_usage;
DROP POLICY IF EXISTS "Users can insert own token_usage" ON token_usage;
DROP POLICY IF EXISTS "Users can update own token_usage" ON token_usage;
DROP POLICY IF EXISTS "Allow all on token_usage" ON token_usage;
CREATE POLICY "Allow all on token_usage" ON token_usage FOR ALL USING (true) WITH CHECK (true);


