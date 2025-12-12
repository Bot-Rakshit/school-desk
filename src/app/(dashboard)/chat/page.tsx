'use client';

import { useEffect, useState, useRef } from 'react';
import { format } from 'date-fns';
import {
  Send, Plus, Trash2, MessageSquare, Loader2,
  Bot, User, Wrench, ChevronDown, ChevronRight, Sparkles, Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface ToolCall {
  name: string;
  arguments: Record<string, unknown>;
  result?: unknown;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  tool_calls?: ToolCall[];
  created_at: string;
}

interface Session {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export default function ChatPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [currentSession, setCurrentSession] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchSessions();
  }, []);

  useEffect(() => {
    if (currentSession) {
      fetchMessages(currentSession);
    } else {
      setMessages([]);
    }
  }, [currentSession]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchSessions = async () => {
    try {
      const res = await fetch('/api/chat');
      const data = await res.json();
      setSessions(data || []);
    } catch {
      toast.error('Failed to load chat history');
    } finally {
      setLoadingSessions(false);
    }
  };

  const fetchMessages = async (sessionId: string) => {
    try {
      const res = await fetch(`/api/chat?session_id=${sessionId}`);
      const data = await res.json();
      setMessages(data || []);
    } catch {
      toast.error('Failed to load messages');
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setLoading(true);

    // Optimistically add user message
    const tempUserMsg: Message = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: userMessage,
      created_at: new Date().toISOString()
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          session_id: currentSession
        })
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error);

      // Update session if new
      if (!currentSession && data.session_id) {
        setCurrentSession(data.session_id);
        fetchSessions();
      }

      // Add assistant message
      const assistantMsg: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.response,
        tool_calls: data.tool_calls,
        created_at: new Date().toISOString()
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (e) {
      toast.error('Failed to send message');
      // Remove optimistic message on error
      setMessages(prev => prev.filter(m => m.id !== tempUserMsg.id));
      setInput(userMessage);
    } finally {
      setLoading(false);
    }
  };

  const startNewChat = () => {
    setCurrentSession(null);
    setMessages([]);
  };

  const deleteSession = async (sessionId: string) => {
    try {
      await fetch(`/api/chat?session_id=${sessionId}`, { method: 'DELETE' });
      setSessions(prev => prev.filter(s => s.id !== sessionId));
      if (currentSession === sessionId) {
        setCurrentSession(null);
        setMessages([]);
      }
      toast.success('Chat deleted');
    } catch {
      toast.error('Failed to delete chat');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-muted/20">
      {/* Sidebar - Chat History - Fixed/Sticky */}
      <div className="hidden md:flex w-72 border-r flex-col bg-background/50 backdrop-blur-sm flex-shrink-0 h-screen sticky top-0">
        <div className="p-4 border-b">
          <Button onClick={startNewChat} className="w-full justify-start gap-2 shadow-sm" variant="outline">
            <Plus className="size-4" />
            New Chat
          </Button>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-3 space-y-1">
            <p className="px-2 text-xs font-semibold text-muted-foreground mb-2 mt-2">History</p>
            {loadingSessions ? (
              <div className="space-y-2 p-2">
                 {[1,2,3].map(i => <div key={i} className="h-10 bg-muted/50 rounded-md animate-pulse" />)}
              </div>
            ) : sessions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm border-2 border-dashed rounded-lg mx-2 bg-muted/20">
                No chats yet
              </div>
            ) : (
              sessions.map((session) => (
                <div
                  key={session.id}
                  className={cn(
                    "group flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all duration-200",
                    currentSession === session.id
                      ? "bg-primary/10 text-primary"
                      : "hover:bg-muted text-muted-foreground hover:text-foreground"
                  )}
                  onClick={() => setCurrentSession(session.id)}
                >
                  <MessageSquare className="size-4 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{session.title || 'New Chat'}</p>
                    <p className="text-[10px] opacity-70">
                      {format(new Date(session.updated_at), 'MMM d')}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSession(session.id);
                    }}
                  >
                    <Trash2 className="size-3" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Messages - Scrollable */}
        <ScrollArea className="flex-1 h-0">
          <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center min-h-[60vh] text-center animate-in fade-in zoom-in-95 duration-500">
                <div className="bg-gradient-to-tr from-primary/20 to-purple-500/20 p-6 rounded-3xl mb-6 shadow-xl shadow-primary/5">
                  <Sparkles className="size-12 text-primary" />
                </div>
                <h2 className="text-2xl font-bold tracking-tight mb-2">How can I help you today?</h2>
                <p className="text-muted-foreground max-w-md mb-8">
                  I'm your AI assistant for School Desk. I can analyze circulars, track dates, or just chat.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
                  {[
                    "Summarize pending circulars",
                    "What are the deadlines this week?",
                    "Draft a reply to the District Officer",
                    "Find the Sports Day notice"
                  ].map((suggestion) => (
                    <Button
                      key={suggestion}
                      variant="outline"
                      className="justify-start h-auto py-3 px-4 text-left whitespace-normal hover:bg-primary/5 hover:border-primary/30 transition-all"
                      onClick={() => setInput(suggestion)}
                    >
                      {suggestion}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "flex gap-4 group",
                    message.role === 'user' ? "flex-row-reverse" : "flex-row"
                  )}
                >
                  <div className={cn(
                    "size-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm",
                    message.role === 'user' ? "bg-primary text-primary-foreground" : "bg-white dark:bg-zinc-800 border"
                  )}>
                    {message.role === 'user' ? <User className="size-4" /> : <Sparkles className="size-4 text-primary" />}
                  </div>
                  
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-5 py-3 shadow-sm",
                      message.role === 'user'
                        ? "bg-primary text-primary-foreground rounded-tr-sm"
                        : "bg-background border rounded-tl-sm"
                    )}
                  >
                    <div className={cn("text-sm leading-relaxed whitespace-pre-wrap", message.role === 'user' ? "text-primary-foreground" : "text-foreground")}>
                      {message.role === 'assistant' ? stripToolJson(message.content) : message.content}
                    </div>
                    
                    {/* Tool calls */}
                    {message.tool_calls && message.tool_calls.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-border/10">
                        {message.tool_calls.map((tool, i) => (
                          <ToolCallDisplay key={i} tool={tool} />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            
            {loading && (
              <div className="flex gap-4">
                 <div className="size-8 rounded-full bg-white dark:bg-zinc-800 border flex items-center justify-center shadow-sm">
                    <Sparkles className="size-4 text-primary" />
                 </div>
                 <div className="bg-background border rounded-2xl rounded-tl-sm px-5 py-4 shadow-sm">
                    <div className="flex gap-1.5">
                       <div className="size-2 bg-primary/40 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                       <div className="size-2 bg-primary/40 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                       <div className="size-2 bg-primary/40 rounded-full animate-bounce"></div>
                    </div>
                 </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input - Fixed at bottom */}
        <div className="flex-shrink-0 p-4 bg-gradient-to-t from-background via-background to-transparent pb-6 border-t">
          <div className="max-w-3xl mx-auto relative shadow-2xl rounded-2xl bg-background border">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message School Desk AI..."
              disabled={loading}
              className="w-full border-0 focus-visible:ring-0 px-4 py-6 pr-14 text-base bg-transparent shadow-none"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2">
               <Button 
                  size="icon" 
                  onClick={sendMessage} 
                  disabled={loading || !input.trim()}
                  className={cn("h-9 w-9 transition-all", input.trim() ? "bg-primary" : "bg-muted text-muted-foreground")}
               >
                 {loading ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
               </Button>
            </div>
          </div>
          <p className="text-[10px] text-center text-muted-foreground mt-3">
             AI can make mistakes. Verify important circular details.
          </p>
        </div>
      </div>
    </div>
  );
}

function stripToolJson(text: string) {
  return text
    .split('\n')
    .filter((l) => {
      const t = l.trim();
      if (!t.startsWith('{')) return true;
      if (t.includes('"tool"') && t.includes('"params"')) return false;
      return true;
    })
    .join('\n')
    .trim();
}

function ToolCallDisplay({ tool }: { tool: ToolCall }) {
  const hasError = !!(tool.result as any)?.error;

  if (tool.name === 'get_reminders' && Array.isArray(tool.result)) {
    return <ReminderList result={tool.result} />;
  }

  if (tool.name === 'search_documents' && Array.isArray(tool.result)) {
    return <DocumentSearchList result={tool.result} />;
  }

  if (tool.name === 'update_document_status') {
    const status = (tool.result as any)?.document?.status;
    return (
      <div className={cn("border rounded-lg p-3 my-2 flex items-center gap-3", hasError ? "bg-red-500/5 border-red-500/20" : "bg-muted/30")}>
        <div className={cn("size-8 rounded-full flex items-center justify-center", hasError ? "bg-red-500/10 text-red-600" : "bg-green-500/10 text-green-600")}>
          {hasError ? <Trash2 className="size-4" /> : <Check className="size-4" />}
        </div>
        <div>
          <p className={cn("text-sm font-medium", hasError && "text-red-600")}>
            {hasError ? 'Could not update status' : 'Status updated'}
          </p>
          {!hasError && status && (
            <p className="text-xs text-muted-foreground">New status: {String(status).toUpperCase()}</p>
          )}
        </div>
      </div>
    );
  }

  if ((tool.name === 'add_reminder' || tool.name === 'update_reminder') && tool.result && !hasError) {
    const reminder = (tool.result as any).reminder;
    return (
      <div className="bg-muted/30 border rounded-lg p-3 my-2 flex items-center gap-3">
        <div className="size-8 rounded-full bg-green-500/10 flex items-center justify-center text-green-600">
          <Check className="size-4" />
        </div>
        <div>
          <p className="text-sm font-medium">{tool.name === 'add_reminder' ? 'Reminder set' : 'Reminder updated'}</p>
          <p className="text-xs text-muted-foreground">{reminder.title} • {format(new Date(reminder.due_date), 'MMM d')}</p>
        </div>
      </div>
    );
  }

  if (tool.name === 'delete_document' || tool.name === 'delete_reminder') {
    const success = (tool.result as any)?.success;
    if (success) {
      return (
        <div className="bg-red-500/5 border border-red-500/20 rounded-lg p-3 my-2 flex items-center gap-3">
          <Trash2 className="size-4 text-red-500" />
          <p className="text-sm font-medium text-red-600">Item deleted</p>
        </div>
      );
    }
  }

  return (
    <div className={cn("text-xs text-muted-foreground mt-2", hasError && "text-red-600")}>
      {hasError ? `Tool failed: ${tool.name}` : `Used tool: ${tool.name}`}
    </div>
  );
}

function ReminderList({ result }: { result: any[] }) {
   if (result.length === 0) return <p className="text-sm text-muted-foreground italic my-2">No reminders found.</p>;

   return (
      <div className="space-y-2 my-3">
         {result.map((reminder: any) => (
            <div key={reminder.id} className="flex items-start gap-3 p-3 bg-card border rounded-lg shadow-sm">
               <div className={cn("mt-0.5 size-4 border rounded flex items-center justify-center", reminder.is_completed ? "bg-primary border-primary" : "border-muted-foreground")}>
                  {reminder.is_completed && <Check className="size-3 text-primary-foreground" />}
               </div>
               <div className="flex-1 min-w-0">
                  <p className={cn("text-sm font-medium", reminder.is_completed && "line-through text-muted-foreground")}>{reminder.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                     <span className={cn("text-xs px-1.5 py-0.5 rounded", new Date(reminder.due_date) < new Date() && !reminder.is_completed ? "bg-red-100 text-red-700" : "bg-muted text-muted-foreground")}>
                        {format(new Date(reminder.due_date), 'MMM d, h:mm a')}
                     </span>
                     {reminder.documents?.title && (
                        <span className="text-xs text-muted-foreground truncate max-w-[150px]">
                           • {reminder.documents.title}
                        </span>
                     )}
                  </div>
               </div>
            </div>
         ))}
      </div>
   );
}

function DocumentSearchList({ result }: { result: any[] }) {
  if (result.length === 0) return <p className="text-sm text-muted-foreground italic my-2">No documents found.</p>;

  return (
    <div className="space-y-2 my-3">
      {result.map((doc: any) => (
        <div key={doc.id} className="flex items-start gap-3 p-3 bg-card border rounded-lg shadow-sm">
          <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
            <MessageSquare className="size-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{doc.title}</p>
            <p className="text-xs text-muted-foreground truncate">{doc.summary || 'No summary'}</p>
            <div className="text-[10px] text-muted-foreground mt-1">{String(doc.status).toUpperCase()}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

