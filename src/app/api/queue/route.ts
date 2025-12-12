import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET() {
  const { data, error } = await supabase
    .from('task_queue')
    .select('*')
    .in('status', ['pending', 'processing'])
    .order('priority', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  const { data, error } = await supabase
    .from('task_queue')
    .insert({
      task_type: body.task_type,
      payload: body.payload,
      priority: body.priority || 5,
      status: 'pending'
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

// Process next task in queue
export async function PATCH(request: NextRequest) {
  const { task_id, status, error_message } = await request.json();

  const updates: Record<string, unknown> = { status };
  if (status === 'completed' || status === 'failed') {
    updates.processed_at = new Date().toISOString();
  }
  if (error_message) {
    updates.error_message = error_message;
  }

  const { data, error } = await supabase
    .from('task_queue')
    .update(updates)
    .eq('id', task_id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
