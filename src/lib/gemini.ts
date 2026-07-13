import { GoogleGenerativeAI } from '@google/generative-ai';

// @ts-expect-error Vite injects import.meta.env at build time
const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(apiKey || '');

export interface AIAnalysisResult {
  title: string;
  category: 'Mechanical' | 'Electrical' | 'Software' | 'General' | 'Safety';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  possible_causes: string[];
  safety_warning: string;
  diagnostic_checks: string[];
}

export async function analyzeIssue(
  assetName: string,
  category: string,
  location: string,
  condition: string,
  complaint: string
): Promise<AIAnalysisResult> {
  if (!apiKey) {
    throw new Error('Gemini API key is missing. Please add VITE_GEMINI_API_KEY to your .env file.');
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const prompt = `
You are a senior maintenance engineering AI assistant. Analyze the following reported issue and generate a professional diagnostic report.

Asset Details:
- Name: ${assetName}
- Category: ${category}
- Location: ${location}
- Current Condition: ${condition}

User's Complaint:
"${complaint}"

Respond ONLY with a valid, raw JSON object matching exactly this schema, without any markdown formatting or backticks:
{
  "title": "A short, professional summary of the issue (max 6 words)",
  "category": "Must be one of: Mechanical, Electrical, Software, General, Safety",
  "priority": "Must be one of: Low, Medium, High, Critical",
  "possible_causes": ["Cause 1", "Cause 2"],
  "safety_warning": "A brief safety warning for the technician",
  "diagnostic_checks": ["Step 1", "Step 2"]
}
`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    
    // Clean up potential markdown formatting if the model disobeys instructions
    const cleanedText = text.replace(/```json/gi, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanedText) as AIAnalysisResult;
    
    return parsed;
  } catch (error) {
    console.error('Gemini AI Analysis Error:', error);
    throw new Error('Failed to analyze the issue with AI. Please proceed manually.');
  }
}
