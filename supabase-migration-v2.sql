-- MIGRATION V2: Sent documents, queue, memory
-- Run this in Supabase SQL Editor

-- Sent/Outgoing documents tracking
CREATE TABLE IF NOT EXISTS sent_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT,
  recipient TEXT NOT NULL,
  recipient_type TEXT DEFAULT 'school', -- school, parent, staff, department, other
  document_type TEXT DEFAULT 'letter', -- letter, circular, notice, memo, email
  status TEXT DEFAULT 'draft', -- draft, sent, acknowledged, follow_up
  sent_date TIMESTAMPTZ,
  acknowledged_date TIMESTAMPTZ,
  related_document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
  file_url TEXT,
  notes TEXT,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Task queue for when tokens are exhausted
CREATE TABLE IF NOT EXISTS task_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_type TEXT NOT NULL, -- process_document, ai_chat, import_cbse
  payload JSONB NOT NULL,
  status TEXT DEFAULT 'pending', -- pending, processing, completed, failed
  priority INTEGER DEFAULT 5, -- 1-10, lower = higher priority
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

-- Memory/context for assistant
CREATE TABLE IF NOT EXISTS assistant_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_type TEXT NOT NULL, -- fact, preference, summary, context
  content TEXT NOT NULL,
  importance INTEGER DEFAULT 5, -- 1-10
  last_accessed TIMESTAMPTZ DEFAULT NOW(),
  access_count INTEGER DEFAULT 1,
  expires_at TIMESTAMPTZ, -- NULL means never expires
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User preferences
CREATE TABLE IF NOT EXISTS user_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Initialize theme preference
INSERT INTO user_preferences (key, value) 
VALUES ('theme', '"light"')
ON CONFLICT (key) DO NOTHING;

-- Enable RLS
ALTER TABLE sent_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE assistant_memory ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

-- Policies
DROP POLICY IF EXISTS "Allow all on sent_documents" ON sent_documents;
DROP POLICY IF EXISTS "Allow all on task_queue" ON task_queue;
DROP POLICY IF EXISTS "Allow all on assistant_memory" ON assistant_memory;
DROP POLICY IF EXISTS "Allow all on user_preferences" ON user_preferences;

CREATE POLICY "Allow all on sent_documents" ON sent_documents FOR ALL USING (true);
CREATE POLICY "Allow all on task_queue" ON task_queue FOR ALL USING (true);
CREATE POLICY "Allow all on assistant_memory" ON assistant_memory FOR ALL USING (true);
CREATE POLICY "Allow all on user_preferences" ON user_preferences FOR ALL USING (true);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_sent_documents_status ON sent_documents(status);
CREATE INDEX IF NOT EXISTS idx_sent_documents_sent_date ON sent_documents(sent_date DESC);
CREATE INDEX IF NOT EXISTS idx_task_queue_status ON task_queue(status, priority);
CREATE INDEX IF NOT EXISTS idx_assistant_memory_type ON assistant_memory(memory_type);
CREATE INDEX IF NOT EXISTS idx_assistant_memory_importance ON assistant_memory(importance DESC);
