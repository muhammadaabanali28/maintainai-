// ============================================================
// Supabase Edge Function: AI Issue Triage
// Deploy with: supabase functions deploy ai-triage
// Set secret: supabase secrets set GEMINI_API_KEY=your_key_here
// ============================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { complaint, assetContext } = await req.json();

    if (!complaint || complaint.trim().length < 5) {
      return new Response(JSON.stringify({ error: 'Complaint too short' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY');
    if (!GEMINI_API_KEY) throw new Error('GEMINI_API_KEY not configured');

    const systemPrompt = `You are a professional maintenance management AI. 
Analyze maintenance complaints and provide structured triage information.
Always respond with valid JSON only. Never include markdown, code blocks, or extra text.
Do not provide unsafe instructions for electrical, mechanical, fire, or industrial hazards.
Always recommend qualified technicians for critical issues.`;

    const userPrompt = `Asset Information:
- Name: ${assetContext?.name || 'Unknown'}
- Category: ${assetContext?.category || 'Unknown'}
- Model: ${assetContext?.model || 'Unknown'}
- Condition: ${assetContext?.condition || 'Unknown'}
- Location: ${assetContext?.location || 'Unknown'}

User Complaint: "${complaint}"

Provide a JSON response with this exact structure:
{
  "title": "Professional 5-10 word issue title",
  "category": "One of: Electrical, Mechanical, Plumbing, HVAC / Cooling, Structural, Safety, IT / Electronics, Leakage / Performance, Other",
  "priority": "One of: Low, Medium, High, Critical",
  "description": "Professional 1-2 sentence description of the issue",
  "possible_causes": ["cause 1", "cause 2", "cause 3"],
  "initial_checks": ["safe check 1", "safe check 2", "safe check 3"],
  "recurring_warning": false
}

Rules:
- Set priority to Critical ONLY for safety hazards (electrical, fire, structural failure, water near electrical)
- initial_checks must be SAFE actions a non-expert can do (visual inspection, turning off, notifying)
- Do NOT suggest dangerous DIY repairs
- If safety hazard, add "⚠️ Turn off the asset and notify maintenance immediately" as first initial_check`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 1024 },
        }),
      }
    );

    if (!response.ok) throw new Error(`Gemini API error: ${response.status}`);

    const geminiData = await response.json();
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Parse JSON from response
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Invalid AI response format');

    const result = JSON.parse(jsonMatch[0]);

    // Validate required fields
    const required = ['title', 'category', 'priority', 'description', 'possible_causes', 'initial_checks'];
    for (const field of required) {
      if (!result[field]) throw new Error(`Missing field: ${field}`);
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('AI Triage error:', error);
    
    // Fallback response so the app doesn't break
    const fallback = {
      title: "Maintenance issue reported",
      category: "Other",
      priority: "Medium",
      description: "A maintenance issue has been reported and requires inspection.",
      possible_causes: ["Component wear", "Environmental factors", "Usage-related"],
      initial_checks: ["Note the issue details", "Avoid using the asset if unsafe", "Notify maintenance team"],
      recurring_warning: false,
      _fallback: true,
      _error: error.message,
    };

    return new Response(JSON.stringify(fallback), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
