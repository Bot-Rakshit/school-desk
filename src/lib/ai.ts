import Cerebras from '@cerebras/cerebras_cloud_sdk';
import { AIProcessingResult, DocumentCategory, Priority } from './types';

const cerebras = new Cerebras({
  apiKey: process.env.CEREBRAS_API_KEY!
});

const SYSTEM_PROMPT = `You are an AI assistant helping a school principal organize documents. 
Analyze the provided document and extract:
1. A concise title (max 10 words)
2. A brief summary (2-3 sentences)
3. Category: one of [circular, letter, email, notice, meeting, report, schedule, form, other]
4. Priority: one of [urgent, high, medium, low] based on time-sensitivity and importance
5. Relevant tags (max 8) - include specific topics, departments, grade levels, events mentioned
6. Key dates mentioned (in ISO format YYYY-MM-DD)
7. Action items that need attention
8. is_official: true if from government body, CBSE, education board, ministry, or official institution. false if personal, informal, or unverified source
9. source_org: The organization/body that issued this document (e.g., "CBSE", "State Education Dept", "Ministry of Education", "Unknown" if unclear)

Respond ONLY with valid JSON in this exact format:
{
  "title": "string",
  "summary": "string",
  "category": "string",
  "priority": "string",
  "tags": ["string"],
  "key_dates": ["YYYY-MM-DD"],
  "action_items": ["string"],
  "is_official": boolean,
  "source_org": "string"
}`;

const CEREBRAS_MODELS = ['gpt-oss-120b', 'llama-3.3-70b'] as const;

interface CerebrasCompletion {
  choices: Array<{ message: { content: string } }>;
  usage?: { total_tokens: number };
}

export async function processDocumentWithAI(content: string, modelIndex = 0): Promise<{ result: AIProcessingResult; tokensUsed: number; provider: 'cerebras' | 'openrouter'; model: string }> {
  const model = CEREBRAS_MODELS[modelIndex] || CEREBRAS_MODELS[0];
  
  try {
    const completion = await cerebras.chat.completions.create({
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `Analyze this document:\n\n${content}` }
      ],
      model: model,
      max_completion_tokens: 1024,
      temperature: 0.2,
      top_p: 1,
      stream: false
    }) as CerebrasCompletion;

    const responseText = completion.choices[0]?.message?.content || '';
    const tokensUsed = completion.usage?.total_tokens || 0;
    
    const parsed = parseAIResponse(responseText);
    return { result: parsed, tokensUsed, provider: 'cerebras', model };
  } catch (error) {
    console.error(`Cerebras ${model} failed:`, error);
    
    // Try next Cerebras model
    if (modelIndex < CEREBRAS_MODELS.length - 1) {
      console.log(`Trying next Cerebras model: ${CEREBRAS_MODELS[modelIndex + 1]}`);
      return await processDocumentWithAI(content, modelIndex + 1);
    }
    
    // Fall back to OpenRouter
    console.log('All Cerebras models failed, falling back to OpenRouter');
    return await processWithOpenRouter(content);
  }
}

async function processWithOpenRouter(content: string): Promise<{ result: AIProcessingResult; tokensUsed: number; provider: 'cerebras' | 'openrouter'; model: string }> {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://school-dashboard.local',
      'X-Title': 'School Dashboard'
    },
    body: JSON.stringify({
      model: 'z-ai/glm-4.5-air:free',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `Analyze this document:\n\n${content}` }
      ],
      max_tokens: 1024,
      temperature: 0.2
    })
  });

  const data = await response.json();
  const responseText = data.choices?.[0]?.message?.content || '';
  const tokensUsed = data.usage?.total_tokens || 500;
  
  const parsed = parseAIResponse(responseText);
  return { result: parsed, tokensUsed, provider: 'openrouter', model: 'glm-4.5-air' };
}

function parseAIResponse(text: string): AIProcessingResult {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        title: parsed.title || 'Untitled Document',
        summary: parsed.summary || 'No summary available',
        category: validateCategory(parsed.category),
        priority: validatePriority(parsed.priority),
        tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 8) : [],
        key_dates: Array.isArray(parsed.key_dates) ? parsed.key_dates : [],
        action_items: Array.isArray(parsed.action_items) ? parsed.action_items : [],
        is_official: Boolean(parsed.is_official),
        source_org: parsed.source_org || 'Unknown'
      };
    }
  } catch (e) {
    console.error('Failed to parse AI response:', e);
  }
  
  return {
    title: 'Untitled Document',
    summary: 'Could not process document automatically',
    category: 'other',
    priority: 'medium',
    tags: [],
    key_dates: [],
    action_items: [],
    is_official: false,
    source_org: 'Unknown'
  };
}

function validateCategory(cat: string): DocumentCategory {
  const valid: DocumentCategory[] = ['circular', 'letter', 'email', 'notice', 'meeting', 'report', 'schedule', 'form', 'other'];
  return valid.includes(cat as DocumentCategory) ? cat as DocumentCategory : 'other';
}

function validatePriority(pri: string): Priority {
  const valid: Priority[] = ['urgent', 'high', 'medium', 'low'];
  return valid.includes(pri as Priority) ? pri as Priority : 'medium';
}
