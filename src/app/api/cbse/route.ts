import { NextResponse } from 'next/server';
import * as cheerio from 'cheerio';
import { supabase } from '@/lib/supabase';
import { extractTextFromPDFUrl } from '@/lib/pdf';
import { processDocumentWithAI } from '@/lib/ai';
import { getCurrentUser } from '@/lib/auth-server';

export interface CBSECircular {
  circular_no: string;
  month: string;
  subject: string;
  document_url: string;
  year: number;
}

async function scrapeCirculars(): Promise<CBSECircular[]> {
  const response = await fetch('https://cbseacademic.nic.in/circulars.html', {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    },
    cache: 'no-store'
  });
  
  const html = await response.text();
  const $ = cheerio.load(html);
  const circulars: CBSECircular[] = [];
  
  // Find the circulars table by id
  $('#circulars tr').each((_, row) => {
    const cells = $(row).find('td');
    if (cells.length >= 3) {
      // Get circular number - it appears twice (hindi/english), extract English one
      const circularNoText = $(cells[0]).find('span.english').text().trim() || $(cells[0]).text().trim();
      // Clean up - remove duplicate text
      const circularNo = circularNoText.split(/\s+/)[0];
      
      // Get month - English version
      const month = $(cells[1]).find('span.english').text().trim() || $(cells[1]).text().trim();
      
      // Get subject and link
      const subjectCell = $(cells[2]);
      const link = subjectCell.find('a').attr('href');
      // Get English subject text
      let subject = subjectCell.find('a span.english').text().trim();
      if (!subject) {
        subject = subjectCell.find('a').text().trim();
      }
      
      // Only get circulars with proper format (Acad-XX/2025 or Skill-XX/2025)
      if (circularNo && circularNo.match(/^(Acad|Skill)-\d+\/\d{4}$/)) {
        const year = parseInt(circularNo.split('/')[1]);
        let documentUrl = link || '';
        
        // Make URL absolute if relative
        if (documentUrl && !documentUrl.startsWith('http')) {
          documentUrl = `https://cbseacademic.nic.in/${documentUrl}`;
        }
        
        circulars.push({
          circular_no: circularNo,
          month,
          subject,
          document_url: documentUrl,
          year
        });
      }
    }
  });
  
  console.log(`Scraped ${circulars.length} circulars from CBSE website`);
  
  // Return only last 10, sorted by circular number (descending)
  return circulars
    .filter(c => c.year === 2025)
    .sort((a, b) => {
      const numA = parseInt(a.circular_no.match(/\d+/)?.[0] || '0');
      const numB = parseInt(b.circular_no.match(/\d+/)?.[0] || '0');
      return numB - numA;
    })
    .slice(0, 10);
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;

    // Scrape fresh data only on first page
    let newCount = 0;
    if (page === 1) {
      const scraped = await scrapeCirculars();
      console.log('Scraped circulars:', scraped.map(c => c.circular_no));
      
      // Get existing circulars from database
      const { data: existing, error: fetchError } = await supabase
        .from('cbse_circulars')
        .select('circular_no');
      
      if (fetchError) {
        console.error('DB fetch error:', fetchError);
        throw fetchError;
      }
      
      // Find new circulars (not in database)
      const existingNos = new Set(existing?.map(e => e.circular_no) || []);
      const newCirculars = scraped.filter(c => !existingNos.has(c.circular_no));
      newCount = newCirculars.length;
      
      // Insert new ones
      if (newCirculars.length > 0) {
        console.log('Inserting new circulars:', newCirculars.map(c => c.circular_no));
        const { error: insertError } = await supabase.from('cbse_circulars').insert(
          newCirculars.map(c => ({
            circular_no: c.circular_no,
            month: c.month,
            subject: c.subject,
            document_url: c.document_url,
            year: c.year,
            is_imported: false
          }))
        );
        if (insertError) {
          console.error('Insert error:', insertError);
        }
      }
    }

    // Fetch paginated results
    const { data: all, error } = await supabase
      .from('cbse_circulars')
      .select('*')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    const circulars = all || [];
    const circularNos = circulars.map(c => c.circular_no).filter(Boolean);
    const imported = new Set<string>();

    if (circularNos.length > 0) {
      const conditions = circularNos.map(no => `title.ilike.%[${no}]%`).join(',');
      const { data: docs } = await supabase
        .from('documents')
        .select('title')
        .eq('user_id', user.id)
        .or(conditions);

      for (const d of docs || []) {
        const m = d.title?.match?.(/\[(Acad-\d+\/\d{4}|Skill-\d+\/\d{4})\]/);
        if (m?.[1]) imported.add(m[1]);
      }
    }

    return NextResponse.json({ 
      circulars: circulars.map(c => ({ ...c, is_imported: imported.has(c.circular_no) })),
      newCount,
      page,
      hasMore: circulars.length === limit
    });
  } catch (error) {
    console.error('CBSE scrape error:', error);
    return NextResponse.json({ error: 'Failed to fetch circulars' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { circular_no } = await request.json();
    
    // Get the circular
    const { data: circular, error: fetchError } = await supabase
      .from('cbse_circulars')
      .select('*')
      .eq('circular_no', circular_no)
      .single();

    if (fetchError || !circular) {
      return NextResponse.json({ error: 'Circular not found' }, { status: 404 });
    }

    // Check if already imported
    const { data: existingDoc } = await supabase
      .from('documents')
      .select('id')
      .ilike('title', `%${circular.circular_no}%`)
      .eq('user_id', user.id)
      .single();

    if (existingDoc) {
      return NextResponse.json({ error: 'Already imported', documentId: existingDoc.id }, { status: 409 });
    }

    // Extract PDF content
    console.log(`Fetching PDF from: ${circular.document_url}`);
    let pdfContent = '';
    if (circular.document_url) {
      pdfContent = await extractTextFromPDFUrl(circular.document_url);
      console.log(`Extracted ${pdfContent.length} characters from CBSE PDF`);
    }

    // Prepare content for AI
    const contentForAI = pdfContent.length > 100 
      ? `CBSE Circular ${circular.circular_no}\nMonth: ${circular.month}\nSubject: ${circular.subject}\n\n--- PDF CONTENT ---\n${pdfContent.slice(0, 15000)}`
      : `CBSE Circular ${circular.circular_no}\nMonth: ${circular.month}\nSubject: ${circular.subject}\n\n(PDF content could not be extracted)`;

    // Process with AI to get proper summary, tags, and action items
    console.log('Processing CBSE circular with AI...');
    const { result: aiResult, tokensUsed, provider } = await processDocumentWithAI(contentForAI);
    console.log('AI processing complete. Action items:', aiResult.action_items);

    // Update token usage
    const today = new Date().toISOString().split('T')[0];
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

    // Create document with AI-processed data
    const { data: doc, error: docError } = await supabase
      .from('documents')
      .insert({
        user_id: user.id,
        title: `[${circular.circular_no}] ${aiResult.title}`,
        original_content: pdfContent.length > 100 ? pdfContent : `CBSE Circular ${circular.circular_no}\n${circular.subject}`,
        summary: aiResult.summary,
        category: 'circular',
        priority: aiResult.priority,
        status: 'pending',
        tags: [...new Set(['CBSE', circular.month, ...aiResult.tags])],
        key_dates: aiResult.key_dates,
        action_items: aiResult.action_items,
        file_url: circular.document_url,
        file_name: `${circular.circular_no}.pdf`,
        file_type: 'application/pdf',
        is_official: true,
        source_org: 'CBSE'
      })
      .select()
      .single();

    if (docError) throw docError;

    // Mark as imported
    await supabase
      .from('cbse_circulars')
      .update({ is_imported: true })
      .eq('circular_no', circular_no);

    return NextResponse.json({ 
      document: doc,
      pdfExtracted: pdfContent.length > 100,
      actionItems: aiResult.action_items
    });
  } catch (error) {
    console.error('Import error:', error);
    return NextResponse.json({ error: 'Failed to import circular' }, { status: 500 });
  }
}
