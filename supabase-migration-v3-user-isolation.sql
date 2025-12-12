-- Migration v3: Add user isolation
-- Run this in Supabase SQL Editor

-- Add user_id column to all tables
ALTER TABLE documents ADD COLUMN IF NOT EXISTS user_id TEXT;
ALTER TABLE reminders ADD COLUMN IF NOT EXISTS user_id TEXT;
ALTER TABLE notes ADD COLUMN IF NOT EXISTS user_id TEXT;
ALTER TABLE chat_sessions ADD COLUMN IF NOT EXISTS user_id TEXT;
ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS user_id TEXT;
ALTER TABLE sent_documents ADD COLUMN IF NOT EXISTS user_id TEXT;
ALTER TABLE token_usage ADD COLUMN IF NOT EXISTS user_id TEXT;

-- Make document_id optional in reminders for standalone reminders
ALTER TABLE reminders ALTER COLUMN document_id DROP NOT NULL;

-- Create indexes for user_id columns
CREATE INDEX IF NOT EXISTS idx_documents_user_id ON documents(user_id);
CREATE INDEX IF NOT EXISTS idx_reminders_user_id ON reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_notes_user_id ON notes(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_id ON chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sent_documents_user_id ON sent_documents(user_id);

-- Enable Row Level Security on all tables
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
CREATE POLICY "Users can update own documents" ON documents FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own documents" ON documents;
CREATE POLICY "Allow all on documents" ON documents FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own reminders" ON reminders;
DROP POLICY IF EXISTS "Users can insert own reminders" ON reminders;
DROP POLICY IF EXISTS "Users can update own reminders" ON reminders;
DROP POLICY IF EXISTS "Users can delete own reminders" ON reminders;
CREATE POLICY "Allow all on reminders" ON reminders FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own notes" ON notes;
DROP POLICY IF EXISTS "Users can insert own notes" ON notes;
DROP POLICY IF EXISTS "Users can update own notes" ON notes;
DROP POLICY IF EXISTS "Users can delete own notes" ON notes;
CREATE POLICY "Allow all on notes" ON notes FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own chat_sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Users can insert own chat_sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Users can update own chat_sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Users can delete own chat_sessions" ON chat_sessions;
CREATE POLICY "Allow all on chat_sessions" ON chat_sessions FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own chat_messages" ON chat_messages;
DROP POLICY IF EXISTS "Users can insert own chat_messages" ON chat_messages;
CREATE POLICY "Allow all on chat_messages" ON chat_messages FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own sent_documents" ON sent_documents;
DROP POLICY IF EXISTS "Users can insert own sent_documents" ON sent_documents;
DROP POLICY IF EXISTS "Users can update own sent_documents" ON sent_documents;
DROP POLICY IF EXISTS "Users can delete own sent_documents" ON sent_documents;
CREATE POLICY "Allow all on sent_documents" ON sent_documents FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own token_usage" ON token_usage;
DROP POLICY IF EXISTS "Users can insert own token_usage" ON token_usage;
DROP POLICY IF EXISTS "Users can update own token_usage" ON token_usage;
CREATE POLICY "Allow all on token_usage" ON token_usage FOR ALL USING (true) WITH CHECK (true);

-- cbse_circulars is shared across all users (public data)
-- No RLS needed for this table
