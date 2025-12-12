import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/auth-server';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const today = new Date().toISOString().split('T')[0];
  const limit = parseInt(process.env.DAILY_TOKEN_LIMIT || '1000000');

  const { data, error } = await supabase
    .from('token_usage')
    .select('*')
    .eq('date', today)
    .eq('user_id', user.id)
    .single();

  if (error && error.code !== 'PGRST116') {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const tokensUsed = data?.tokens_used || 0;

  return NextResponse.json({
    tokensUsed,
    limit,
    remaining: limit - tokensUsed,
    percentage: Math.round((tokensUsed / limit) * 100)
  });
}
