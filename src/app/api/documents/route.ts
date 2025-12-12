import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/auth-server';
import { processDocumentWithAI } from '@/lib/ai';

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const searchParams = request.nextUrl.searchParams;
  const category = searchParams.get('category');
  const status = searchParams.get('status');
  const search = searchParams.get('search');

  let query = supabase
    .from('documents')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (category && category !== 'all') {
    query = query.eq('category', category);
  }
  if (status && status !== 'all') {
    query = query.eq('status', status);
  }
  if (search) {
    query = query.or(`title.ilike.%${search}%,summary.ilike.%${search}%,original_content.ilike.%${search}%`);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { content, file_url, file_name, file_type } = body;

    // Check token limit
    const today = new Date().toISOString().split('T')[0];
    const { data: tokenData } = await supabase
      .from('token_usage')
      .select('tokens_used')
      .eq('date', today)
      .eq('user_id', user.id)
      .single();

    const currentUsage = tokenData?.tokens_used || 0;
    const limit = parseInt(process.env.DAILY_TOKEN_LIMIT || '1000000');

    if (currentUsage >= limit) {
      return NextResponse.json(
        { error: 'Daily token limit reached. Please try again tomorrow.' },
        { status: 429 }
      );
    }

    // Process with AI
    const { result, tokensUsed, provider, model } = await processDocumentWithAI(content);

    // Save document
    const { data: doc, error: docError } = await supabase
      .from('documents')
      .insert({
        user_id: user.id,
        title: result.title,
        original_content: content,
        summary: result.summary,
        category: result.category,
        priority: result.priority,
        tags: result.tags,
        key_dates: result.key_dates,
        action_items: result.action_items,
        file_url,
        file_name,
        file_type,
        status: 'pending',
        is_official: result.is_official,
        source_org: result.source_org
      })
      .select()
      .single();

    if (docError) {
      return NextResponse.json({ error: docError.message }, { status: 500 });
    }

    // Update token usage
    const { data: existingUsage } = await supabase
      .from('token_usage')
      .select('*')
      .eq('date', today)
      .eq('user_id', user.id)
      .single();

    if (existingUsage) {
      await supabase
        .from('token_usage')
        .update({ tokens_used: existingUsage.tokens_used + tokensUsed })
        .eq('date', today)
        .eq('user_id', user.id);
    } else {
      await supabase
        .from('token_usage')
        .insert({ date: today, tokens_used: tokensUsed, provider, user_id: user.id });
    }

    return NextResponse.json({ document: doc, tokensUsed, provider, model });
  } catch (error) {
    console.error('Error processing document:', error);
    return NextResponse.json({ error: 'Failed to process document' }, { status: 500 });
  }
}
