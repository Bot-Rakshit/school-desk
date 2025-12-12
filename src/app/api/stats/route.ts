import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/auth-server';

export async function GET() {
  const user = await getCurrentUser();
  
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Get document stats
    const { data: documents } = await supabase
      .from('documents')
      .select('status, priority')
      .eq('user_id', user.id);

    // Get overdue reminders
    const { data: overdueReminders } = await supabase
      .from('reminders')
      .select('id')
      .eq('user_id', user.id)
      .eq('is_completed', false)
      .lt('due_date', new Date().toISOString());

    // Get reminders due this week
    const weekFromNow = new Date();
    weekFromNow.setDate(weekFromNow.getDate() + 7);
    const { data: dueThisWeek } = await supabase
      .from('reminders')
      .select('id')
      .eq('user_id', user.id)
      .eq('is_completed', false)
      .gte('due_date', new Date().toISOString())
      .lte('due_date', weekFromNow.toISOString());

    // Get sent documents count
    const { count: sentCount } = await supabase
      .from('sent_documents')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id);

    const stats = {
      total: documents?.length || 0,
      pending: documents?.filter(d => d.status === 'pending').length || 0,
      in_progress: documents?.filter(d => d.status === 'in_progress').length || 0,
      completed: documents?.filter(d => d.status === 'completed').length || 0,
      urgent: documents?.filter(d => d.priority === 'urgent').length || 0,
      overdue_reminders: overdueReminders?.length || 0,
      sent_documents: sentCount || 0,
      due_this_week: dueThisWeek?.length || 0
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
