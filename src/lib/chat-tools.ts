import { supabase } from './supabase';

export const TOOL_DEFINITIONS = [
  {
    name: 'search_documents',
    description: 'Search through all documents by keyword, category, status, or priority. Use this to find specific circulars, letters, notices, etc.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search keyword to find in title, summary, or content' },
        category: { type: 'string', enum: ['circular', 'letter', 'email', 'notice', 'meeting', 'report', 'schedule', 'form', 'other'], description: 'Filter by document category' },
        status: { type: 'string', enum: ['pending', 'in_progress', 'completed', 'archived'], description: 'Filter by status' },
        priority: { type: 'string', enum: ['urgent', 'high', 'medium', 'low'], description: 'Filter by priority' },
        is_official: { type: 'boolean', description: 'Filter official vs unofficial documents' },
        limit: { type: 'number', description: 'Max results to return (default 5)' }
      }
    }
  },
  {
    name: 'get_document_details',
    description: 'Get full details of a specific document including notes and reminders',
    parameters: {
      type: 'object',
      properties: {
        document_id: { type: 'string', description: 'The UUID of the document' }
      },
      required: ['document_id']
    }
  },
  {
    name: 'get_reminders',
    description: 'Get reminders filtered by status, date range, or document',
    parameters: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['pending', 'completed', 'all'], description: 'Filter by status (default: pending)' },
        days_ahead: { type: 'number', description: 'Get reminders due within this many days' },
        document_id: { type: 'string', description: 'Filter by specific document' }
      }
    }
  },
  {
    name: 'delete_document',
    description: 'Delete a document and all its associated data',
    parameters: {
      type: 'object',
      properties: {
        document_id: { type: 'string', description: 'The UUID of the document to delete' }
      },
      required: ['document_id']
    }
  },
  {
    name: 'delete_reminder',
    description: 'Delete a specific reminder',
    parameters: {
      type: 'object',
      properties: {
        reminder_id: { type: 'string', description: 'The UUID of the reminder to delete' }
      },
      required: ['reminder_id']
    }
  },
  {
    name: 'update_reminder',
    description: 'Update a reminder\'s details or status',
    parameters: {
      type: 'object',
      properties: {
        reminder_id: { type: 'string', description: 'The UUID of the reminder' },
        title: { type: 'string', description: 'New title' },
        due_date: { type: 'string', description: 'New due date (ISO format)' },
        is_completed: { type: 'boolean', description: 'Mark as completed or pending' }
      },
      required: ['reminder_id']
    }
  },
  {
    name: 'get_action_items',
    description: 'Get all pending action items from documents that need attention',
    parameters: {
      type: 'object',
      properties: {
        priority: { type: 'string', enum: ['urgent', 'high', 'medium', 'low'], description: 'Filter by priority' }
      }
    }
  },
  {
    name: 'get_documents_summary',
    description: 'Get a summary/statistics of all documents - counts by category, status, priority',
    parameters: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'get_recent_documents',
    description: 'Get the most recently added documents',
    parameters: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Number of documents to return (default 5)' }
      }
    }
  },
  {
    name: 'add_reminder',
    description: 'Add a new reminder. Can be linked to a document or standalone.',
    parameters: {
      type: 'object',
      properties: {
        document_id: { type: 'string', description: 'Optional: The document UUID to link reminder to. Leave empty for standalone reminders.' },
        title: { type: 'string', description: 'Reminder title/description' },
        due_date: { type: 'string', description: 'Due date in ISO format (YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss)' }
      },
      required: ['title', 'due_date']
    }
  },
  {
    name: 'update_document_status',
    description: 'Update the status of a document',
    parameters: {
      type: 'object',
      properties: {
        document_id: { type: 'string', description: 'The document UUID' },
        id: { type: 'string', description: 'Alias for document_id' },
        status: { type: 'string', enum: ['pending', 'in_progress', 'completed', 'archived', 'done'], description: 'New status (use completed; done is accepted as alias)' },
        new_status: { type: 'string', enum: ['pending', 'in_progress', 'completed', 'archived', 'done'], description: 'Alias for status' }
      },
      required: []
    }
  },
  {
    name: 'search_by_date',
    description: 'Find documents with key dates in a specific range',
    parameters: {
      type: 'object',
      properties: {
        start_date: { type: 'string', description: 'Start date (YYYY-MM-DD)' },
        end_date: { type: 'string', description: 'End date (YYYY-MM-DD)' }
      }
    }
  },
  {
    name: 'get_cbse_circulars',
    description: 'Get latest CBSE circulars that have been scraped',
    parameters: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Number to return (default 10)' }
      }
    }
  }
];

export async function executeTool(userId: string, name: string, args: Record<string, unknown>): Promise<unknown> {
  switch (name) {
    case 'search_documents': {
      let query = supabase.from('documents').select('id, title, summary, category, priority, status, is_official, source_org, tags, created_at');
      query = query.eq('user_id', userId);
      
      if (args.category) query = query.eq('category', args.category);
      if (args.status) query = query.eq('status', args.status);
      if (args.priority) query = query.eq('priority', args.priority);
      if (typeof args.is_official === 'boolean') query = query.eq('is_official', args.is_official);
      if (args.query) {
        query = query.or(`title.ilike.%${args.query}%,summary.ilike.%${args.query}%,original_content.ilike.%${args.query}%`);
      }
      
      const { data, error } = await query.order('created_at', { ascending: false }).limit(Number(args.limit) || 5);
      if (error) throw error;
      return data;
    }

    case 'get_document_details': {
      const [docRes, notesRes, remindersRes] = await Promise.all([
        supabase.from('documents').select('*').eq('id', args.document_id).eq('user_id', userId).single(),
        supabase.from('notes').select('*').eq('document_id', args.document_id).eq('user_id', userId).order('created_at', { ascending: false }),
        supabase.from('reminders').select('*').eq('document_id', args.document_id).eq('user_id', userId).order('due_date', { ascending: true })
      ]);
      
      return {
        document: docRes.data,
        notes: notesRes.data || [],
        reminders: remindersRes.data || []
      };
    }

    case 'get_reminders': {
      let query = supabase
        .from('reminders')
        .select('*, documents(title)')
        .eq('user_id', userId)
        .order('due_date', { ascending: true });
      
      if (args.status === 'pending' || !args.status) query = query.eq('is_completed', false);
      else if (args.status === 'completed') query = query.eq('is_completed', true);
      
      if (args.document_id) query = query.eq('document_id', args.document_id);
      
      if (args.days_ahead) {
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + Number(args.days_ahead));
        query = query.lte('due_date', futureDate.toISOString());
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    }

    case 'delete_document': {
      // Supabase cascade delete should handle related notes/reminders if configured, 
      // but let's be safe or assume cascade is on.
      const { error } = await supabase.from('documents').delete().eq('id', args.document_id).eq('user_id', userId);
      if (error) throw error;
      return { success: true, message: 'Document deleted' };
    }

    case 'delete_reminder': {
      const { error } = await supabase.from('reminders').delete().eq('id', args.reminder_id).eq('user_id', userId);
      if (error) throw error;
      return { success: true, message: 'Reminder deleted' };
    }

    case 'update_reminder': {
      const updates: any = {};
      if (args.title) updates.title = args.title;
      if (args.due_date) updates.due_date = args.due_date;
      if (typeof args.is_completed === 'boolean') updates.is_completed = args.is_completed;
      
      const { data, error } = await supabase
        .from('reminders')
        .update(updates)
        .eq('id', args.reminder_id)
        .eq('user_id', userId)
        .select()
        .single();
        
      if (error) throw error;
      return { success: true, reminder: data };
    }

    case 'get_action_items': {
      let query = supabase
        .from('documents')
        .select('id, title, priority, action_items, status')
        .eq('user_id', userId)
        .not('action_items', 'eq', '{}')
        .neq('status', 'completed')
        .neq('status', 'archived');
      
      if (args.priority) query = query.eq('priority', args.priority);
      
      const { data, error } = await query.order('priority', { ascending: true });
      if (error) throw error;
      return data;
    }

    case 'get_documents_summary': {
      const { data, error } = await supabase.from('documents').select('category, status, priority, is_official').eq('user_id', userId);
      if (error) throw error;
      
      const summary = {
        total: data.length,
        by_category: {} as Record<string, number>,
        by_status: {} as Record<string, number>,
        by_priority: {} as Record<string, number>,
        official: 0,
        unofficial: 0
      };
      
      data.forEach(doc => {
        summary.by_category[doc.category] = (summary.by_category[doc.category] || 0) + 1;
        summary.by_status[doc.status] = (summary.by_status[doc.status] || 0) + 1;
        summary.by_priority[doc.priority] = (summary.by_priority[doc.priority] || 0) + 1;
        if (doc.is_official) summary.official++; else summary.unofficial++;
      });
      
      return summary;
    }

    case 'get_recent_documents': {
      const { data, error } = await supabase
        .from('documents')
        .select('id, title, summary, category, priority, status, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(Number(args.limit) || 5);
      if (error) throw error;
      return data;
    }

    case 'add_reminder': {
      const insertData: Record<string, unknown> = {
        user_id: userId,
        title: args.title as string,
        due_date: args.due_date as string
      };
      
      // Only add document_id if provided and valid
      if (args.document_id && typeof args.document_id === 'string' && args.document_id.length > 0) {
        insertData.document_id = args.document_id;
      }
      
      const { data, error } = await supabase
        .from('reminders')
        .insert(insertData)
        .select()
        .single();
      
      if (error) {
        console.error('Add reminder error:', error);
        throw error;
      }
      return { success: true, reminder: data };
    }

    case 'update_document_status': {
      const docId = (args.document_id || args.id) as string | undefined;
      const rawStatusInput = ((args.status || args.new_status) as string | undefined) || undefined;
      if (!docId) throw new Error('Missing document id');
      if (!rawStatusInput) throw new Error('Missing new status');

      const rawStatus = rawStatusInput.toLowerCase();
      const status = rawStatus === 'done' ? 'completed' : rawStatus;
      const allowed = new Set(['pending', 'in_progress', 'completed', 'archived']);
      if (!allowed.has(status)) {
        throw new Error(`Invalid status "${rawStatusInput}". Use one of: pending, in_progress, completed, archived`);
      }

      const { data, error } = await supabase
        .from('documents')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', docId)
        .eq('user_id', userId)
        .select()
        .single();
      if (error) throw error;
      if (!data) throw new Error('No document was updated (not found or not accessible).');
      return { success: true, document: data };
    }

    case 'search_by_date': {
      const { data, error } = await supabase
        .from('documents')
        .select('id, title, summary, key_dates, priority, status')
        .eq('user_id', userId);
      if (error) throw error;
      
      const startDate = args.start_date as string;
      const endDate = args.end_date as string;
      
      return data.filter(doc => {
        if (!doc.key_dates || doc.key_dates.length === 0) return false;
        return doc.key_dates.some((date: string) => {
          if (!startDate && !endDate) return true;
          if (startDate && date < startDate) return false;
          if (endDate && date > endDate) return false;
          return true;
        });
      });
    }

    case 'get_cbse_circulars': {
      const { data, error } = await supabase
        .from('cbse_circulars')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(Number(args.limit) || 10);
      if (error) throw error;
      return data;
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}
