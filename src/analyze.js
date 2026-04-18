import Anthropic from '@anthropic-ai/sdk';
import { config } from './config.js';

const client = new Anthropic({ apiKey: config.anthropicApiKey });

const SYSTEM = `You analyze PDF documents from wealth management / RIA websites and return strict JSON.
Decide if the PDF is a NEW CLIENT INTAKE / ONBOARDING form (to collect applicant data), versus a brochure, ADV, fee schedule, privacy notice, newsletter, or marketing piece.
Count fillable fields: blank lines to write on, checkboxes, signature lines, tables of account info, Yes/No toggles. Do not count headers or instructions.
Count physical pages.
Respond with ONLY JSON, no prose.`;

const SCHEMA_HINT = `{
  "isIntakeForm": boolean,
  "pageCount": number,
  "fieldCount": number,
  "documentType": "intake" | "adv" | "brochure" | "fee_schedule" | "privacy" | "other",
  "notes": string
}`;

export async function analyzePdf(pdfUrl) {
  const resp = await client.messages.create({
    model: config.claudeModel,
    max_tokens: 400,
    system: SYSTEM,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'document', source: { type: 'url', url: pdfUrl } },
          {
            type: 'text',
            text: `Analyze this PDF and return JSON matching exactly this shape:\n${SCHEMA_HINT}`,
          },
        ],
      },
    ],
  });
  const text = resp.content.map((c) => (c.type === 'text' ? c.text : '')).join('').trim();
  const jsonStart = text.indexOf('{');
  const jsonEnd = text.lastIndexOf('}');
  if (jsonStart === -1 || jsonEnd === -1) {
    throw new Error(`Claude did not return JSON: ${text.slice(0, 200)}`);
  }
  const parsed = JSON.parse(text.slice(jsonStart, jsonEnd + 1));
  return {
    isIntakeForm: Boolean(parsed.isIntakeForm),
    pageCount: Number(parsed.pageCount) || 0,
    fieldCount: Number(parsed.fieldCount) || 0,
    documentType: parsed.documentType || 'other',
    notes: String(parsed.notes || '').slice(0, 400),
  };
}
