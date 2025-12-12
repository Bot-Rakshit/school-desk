import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/auth-server';
import { TOOL_DEFINITIONS, executeTool } from '@/lib/chat-tools';
import Cerebras from '@cerebras/cerebras_cloud_sdk';

const cerebras = new Cerebras({
  apiKey: process.env.CEREBRAS_API_KEY!
});

const CEREBRAS_MODEL = 'gpt-oss-120b';
const OPENROUTER_MODEL = 'z-ai/glm-4.5-air:free';

async function callOpenRouter(messages: Array<{ role: string; content: string }>, tools?: any[]) {
  const body: any = {
    model: OPENROUTER_MODEL,
    messages,
    max_tokens: 2048,
    temperature: 0.3
  };
  if (tools) body.tools = tools;
  
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://school-dashboard.local',
      'X-Title': 'School Dashboard'
    },
    body: JSON.stringify(body)
  });
  return response.json();
}

const SYSTEM_PROMPT = `You are a helpful AI assistant for a school principal named "Mom". You help her manage school documents, circulars, letters, notices, reminders, and administrative tasks.

You have access to tools to search and manage documents. Always use tools when the user asks about:
- Finding or searching documents
- Checking reminders or deadlines
- Looking up action items
- Getting document statistics
- Updating document status
- Adding, editing, or deleting reminders
- Deleting documents

Be concise, friendly, and proactive. If you find important deadlines or urgent items, highlight them.
When showing results, format them nicely and include relevant details.
If you can't find something, suggest alternatives or ask clarifying questions.

Current date: ${new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`;

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  tool_calls?: Array<{ name: string; arguments: Record<string, unknown>; result?: unknown }>;
}

function summarizeToolResult(toolName: string, result: unknown): string {
  if (!result) return 'No result.';
  if (typeof result === 'string') return result;
  if (Array.isArray(result)) {
    if (toolName === 'search_documents') return `Found ${result.length} document(s).`;
    if (toolName === 'get_reminders') return `Found ${result.length} reminder(s).`;
    return `Returned ${result.length} item(s).`;
  }
  const r: any = result as any;
  if (r.error) return `Error: ${String(r.error)}`;
  if (toolName === 'update_document_status' && r.document) {
    return `Updated status to ${String(r.document.status).toUpperCase()}.`;
  }
  if (toolName === 'delete_document' && r.success) return 'Document deleted.';
  if (toolName === 'delete_reminder' && r.success) return 'Reminder deleted.';
  if ((toolName === 'add_reminder' || toolName === 'update_reminder') && r.reminder) {
    return `Reminder saved: ${String(r.reminder.title)}.`;
  }
  if (toolName === 'get_documents_summary' && typeof r.total === 'number') {
    return `You have ${r.total} document(s).`;
  }
  return 'Done.';
}

function extractJsonObjects(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = -1;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === '}') {
      if (depth > 0) depth--;
      if (depth === 0 && start !== -1) {
        out.push(text.slice(start, i + 1));
        start = -1;
      }
    }
  }
  return out;
}

function sanitizeAssistantText(text: string): string {
  const lines = text.split('\n');
  const filtered = lines.filter((l) => {
    const t = l.trim();
    if (!t.startsWith('{')) return true;
    if (t.includes('"tool"') && t.includes('"params"')) return false;
    if (t.includes('"tool"') && t.includes('"document_id"')) return false;
    return true;
  });
  return filtered.join('\n').trim();
}

function parseStatusFromText(text: string): string | null {
  const t = text.toLowerCase();
  if (t.includes('in progress') || t.includes('in_progress')) return 'in_progress';
  if (t.includes('archive') || t.includes('archived')) return 'archived';
  if (t.includes('complete') || t.includes('completed') || t.includes('done')) return 'completed';
  if (t.includes('pending')) return 'pending';
  return null;
}

function extractUuid(text: string): string | null {
  const m = text.match(/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/);
  return m ? m[0] : null;
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { message, session_id } = await request.json();

    // Get or create session
    let sessionId = session_id;
    if (!sessionId) {
      const { data: newSession } = await supabase
        .from('chat_sessions')
        .insert({ title: message.slice(0, 50), user_id: user.id })
        .select()
        .single();
      sessionId = newSession?.id;
    }

    // Get chat history for context (last 10 messages)
    const { data: history } = await supabase
      .from('chat_messages')
      .select('role, content, tool_calls')
      .eq('session_id', sessionId)
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(10);

    // Build messages array
    const messages: Array<{ role: string; content: string }> = [
      { role: 'system', content: SYSTEM_PROMPT }
    ];

    // Add history
    if (history) {
      for (const msg of history) {
        messages.push({ role: msg.role, content: msg.content });
      }
    }

    // Add current message
    messages.push({ role: 'user', content: message });

    // Save user message
    await supabase.from('chat_messages').insert({
      session_id: sessionId,
      user_id: user.id,
      role: 'user',
      content: message
    });

    // Deterministic status updates (avoid the model "saying" it did it when it didn't)
    const requestedStatus = parseStatusFromText(String(message || ''));
    if (requestedStatus) {
      const explicitId = extractUuid(String(message || ''));
      let docId = explicitId;

      if (!docId && String(message || '').toLowerCase().includes('only')) {
        const recent = await executeTool(user.id, 'get_recent_documents', { limit: 2 });
        if (Array.isArray(recent) && recent.length === 1) {
          docId = (recent[0] as any).id;
        }
      }

      if (docId) {
        const toolCalls: Array<{ name: string; arguments: Record<string, unknown>; result?: unknown }> = [];
        const result = await executeTool(user.id, 'update_document_status', { document_id: docId, status: requestedStatus });
        toolCalls.push({ name: 'update_document_status', arguments: { document_id: docId, status: requestedStatus }, result });

        const updatedDoc = (result as any)?.document;
        const response = updatedDoc
          ? `Status updated to ${String(updatedDoc.status).toUpperCase()} for “${updatedDoc.title}”.`
          : 'Could not update status.';

        await supabase.from('chat_messages').insert({
          session_id: sessionId,
          user_id: user.id,
          role: 'assistant',
          content: response,
          tool_calls: toolCalls
        });

        return NextResponse.json({ response, session_id: sessionId, tool_calls: toolCalls });
      }
    }

    // If the user pasted tool JSON blocks, execute them directly (never echo JSON back)
    const parsedToolBlocks = extractJsonObjects(String(message || ''))
      .map((s) => {
        try {
          return JSON.parse(s);
        } catch {
          return null;
        }
      })
      .filter(Boolean) as Array<{ tool?: string; params?: Record<string, unknown> }>;

    if (parsedToolBlocks.length > 0 && parsedToolBlocks.every(b => typeof b.tool === 'string')) {
      const toolCalls: Array<{ name: string; arguments: Record<string, unknown>; result?: unknown }> = [];
      let searchDocs: any[] | null = null;

      for (const b of parsedToolBlocks) {
        const toolName = b.tool as string;
        const toolArgs = (b.params || {}) as Record<string, unknown>;
        const result = await executeTool(user.id, toolName, toolArgs);
        toolCalls.push({ name: toolName, arguments: toolArgs, result });
        if (toolName === 'search_documents' && Array.isArray(result)) {
          searchDocs = result as any[];
        }
      }

      // If update_document_status used a placeholder id, try to resolve to the only doc from search
      const last = toolCalls[toolCalls.length - 1];
      if (last?.name === 'update_document_status') {
        const args = last.arguments as any;
        const docId = (args.document_id || args.id) as string | undefined;
        const looksPlaceholder = !docId || !String(docId).match(/^[0-9a-fA-F-]{36}$/);
        if (looksPlaceholder && searchDocs && searchDocs.length === 1) {
          const fixedArgs = { ...args, document_id: searchDocs[0].id };
          const fixedResult = await executeTool(user.id, 'update_document_status', fixedArgs);
          toolCalls.push({ name: 'update_document_status', arguments: fixedArgs, result: fixedResult });
        }
      }

      const updated = toolCalls.slice().reverse().find(t => t.name === 'update_document_status' && (t.result as any)?.document);
      const updatedDoc = updated ? (updated.result as any).document : null;
      const response = updatedDoc
        ? `Status updated to ${String(updatedDoc.status).toUpperCase()} for “${updatedDoc.title}”.`
        : 'Done.';

      await supabase.from('chat_messages').insert({
        session_id: sessionId,
        user_id: user.id,
        role: 'assistant',
        content: response,
        tool_calls: toolCalls
      });

      return NextResponse.json({ response, session_id: sessionId, tool_calls: toolCalls });
    }

    // Call Cerebras with tools
    const toolsFormatted = TOOL_DEFINITIONS.map(t => ({
      type: 'function' as const,
      function: {
        name: t.name,
        description: t.description,
        parameters: t.parameters
      }
    }));

    let response: string = '';
    let toolCalls: Array<{ name: string; arguments: Record<string, unknown>; result?: unknown }> = [];
    
    // Mutating tools - after these, we should get final response immediately
    const mutatingTools = ['add_reminder', 'update_reminder', 'delete_reminder', 'delete_document', 'update_document_status'];
    
    // First call - allow tools (try Cerebras, fallback to OpenRouter)
    let completion: any;
    let usedProvider = 'cerebras';
    
    try {
      completion = await cerebras.chat.completions.create({
        model: CEREBRAS_MODEL,
        messages: messages as Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
        tools: toolsFormatted,
        tool_choice: 'auto',
        max_completion_tokens: 2048,
        temperature: 0.3
      });
    } catch (cerebrasError) {
      console.log('Cerebras failed, falling back to OpenRouter:', cerebrasError);
      usedProvider = 'openrouter';
      completion = await callOpenRouter(messages, toolsFormatted);
    }

    const choice = completion.choices[0];
    const assistantMessage = choice.message;

    // Check if there are tool calls
    if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
      // Execute each tool (only once per tool name to prevent duplicates)
      const executedTools = new Set<string>();
      
      for (const toolCall of assistantMessage.tool_calls) {
        const toolName = toolCall.function.name;
        const toolArgs = JSON.parse(toolCall.function.arguments || '{}');
        
        // Create a unique key for this tool call
        const toolKey = `${toolName}:${JSON.stringify(toolArgs)}`;
        
        // Skip if already executed
        if (executedTools.has(toolKey)) {
          continue;
        }
        executedTools.add(toolKey);
        
        try {
          const result = await executeTool(user.id, toolName, toolArgs);
          toolCalls.push({ name: toolName, arguments: toolArgs, result });
          
          // Add tool result to messages for final response
          messages.push({
            role: 'system',
            content: `Tool result (${toolName}): ${summarizeToolResult(toolName, result)} Do not show raw tool inputs/results as JSON. Do not claim success unless the tool result indicates success.`
          });
        } catch (error) {
          toolCalls.push({ name: toolName, arguments: toolArgs, result: { error: String(error) } });
          messages.push({
            role: 'system',
            content: `Tool ${toolName} failed: ${String(error)} Tell the user the action did not complete. Do not claim success.`
          });
        }
      }
      
      // Now get final text response (no more tools)
      let finalCompletion: any;
      try {
        finalCompletion = await cerebras.chat.completions.create({
          model: CEREBRAS_MODEL,
          messages: messages as Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
          max_completion_tokens: 2048,
          temperature: 0.3
        });
      } catch {
        finalCompletion = await callOpenRouter(messages);
      }
      
      response = finalCompletion.choices[0]?.message?.content || 'Done!';
    } else {
      // No tool calls, just text response
      response = assistantMessage.content || 'I apologize, I could not generate a response.';
    }

    response = sanitizeAssistantText(response);

    // Save assistant message
    await supabase.from('chat_messages').insert({
      session_id: sessionId,
      user_id: user.id,
      role: 'assistant',
      content: response,
      tool_calls: toolCalls.length > 0 ? toolCalls : null
    });

    // Update session title if first message - generate smart title
    if (!session_id) {
      let smartTitle = message.slice(0, 30);
      try {
        let titleCompletion: any;
        const titleMessages = [
          { role: 'system', content: 'Generate a very short (2-4 words max) title for this chat. Just output the title, nothing else. Examples: "CBSE Deadline Query", "Reminder Setup", "Document Search", "Sports Day Info"' },
          { role: 'user', content: message }
        ];
        try {
          titleCompletion = await cerebras.chat.completions.create({
            model: CEREBRAS_MODEL,
            messages: titleMessages as any,
            max_completion_tokens: 20,
            temperature: 0.5
          });
        } catch {
          titleCompletion = await callOpenRouter(titleMessages);
        }
        smartTitle = titleCompletion.choices[0]?.message?.content?.trim().slice(0, 40) || smartTitle;
      } catch { }
      
      await supabase
        .from('chat_sessions')
        .update({ title: smartTitle, updated_at: new Date().toISOString() })
        .eq('id', sessionId);
    } else {
      await supabase
        .from('chat_sessions')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', sessionId);
    }

    // Update token usage
    const today = new Date().toISOString().split('T')[0];
    const estimatedTokens = (message.length + response.length) / 4 + 500; // rough estimate
    
    const { data: existingUsage } = await supabase
      .from('token_usage')
      .select('*')
      .eq('date', today)
      .eq('user_id', user.id)
      .single();

    if (existingUsage) {
      await supabase
        .from('token_usage')
        .update({ tokens_used: existingUsage.tokens_used + estimatedTokens })
        .eq('date', today)
        .eq('user_id', user.id);
    } else {
      await supabase
        .from('token_usage')
        .insert({ date: today, tokens_used: estimatedTokens, provider: 'cerebras', user_id: user.id });
    }

    return NextResponse.json({
      response,
      session_id: sessionId,
      tool_calls: toolCalls
    });
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json({ error: 'Failed to process message' }, { status: 500 });
  }
}

// Get chat sessions
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const sessionId = request.nextUrl.searchParams.get('session_id');

  if (sessionId) {
    // Get messages for a session
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('session_id', sessionId)
      .eq('user_id', user.id)
      .order('created_at', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json(data);
  }

  // Get all sessions
  const { data, error } = await supabase
    .from('chat_sessions')
    .select('*')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data);
}

// Delete a session
export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const sessionId = request.nextUrl.searchParams.get('session_id');
  
  if (!sessionId) {
    return NextResponse.json({ error: 'session_id required' }, { status: 400 });
  }

  const { error } = await supabase
    .from('chat_sessions')
    .delete()
    .eq('id', sessionId)
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
