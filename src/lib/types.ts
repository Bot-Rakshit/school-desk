export type DocumentCategory = 
  | 'circular'
  | 'letter'
  | 'email'
  | 'notice'
  | 'meeting'
  | 'report'
  | 'schedule'
  | 'form'
  | 'other';

export type Priority = 'urgent' | 'high' | 'medium' | 'low';

export type DocumentStatus = 'pending' | 'in_progress' | 'completed' | 'archived';

export interface Document {
  id: string;
  title: string;
  original_content: string;
  summary: string;
  category: DocumentCategory;
  priority: Priority;
  status: DocumentStatus;
  tags: string[];
  key_dates: string[];
  action_items: string[];
  file_url?: string;
  file_name?: string;
  file_type?: string;
  is_official: boolean;
  source_org?: string;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  tool_calls?: ToolCall[];
  created_at: string;
}

export interface ToolCall {
  name: string;
  arguments: Record<string, unknown>;
  result?: unknown;
}

export interface ChatSession {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  document_id: string;
  content: string;
  created_at: string;
}

export interface Reminder {
  id: string;
  document_id: string;
  title: string;
  due_date: string;
  is_completed: boolean;
  created_at: string;
}

export interface TokenUsage {
  id: string;
  date: string;
  tokens_used: number;
  provider: 'cerebras' | 'openrouter';
}

export interface AIProcessingResult {
  title: string;
  summary: string;
  category: DocumentCategory;
  priority: Priority;
  tags: string[];
  key_dates: string[];
  action_items: string[];
  is_official: boolean;
  source_org: string;
}
