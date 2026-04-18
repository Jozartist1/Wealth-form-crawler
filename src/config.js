import 'dotenv/config';

function required(name) {
  const v = process.env[name];
  if (!v || v.startsWith('fc-xxx') || v.startsWith('sk-ant-xxx')) {
    throw new Error(`Missing or placeholder env var: ${name}. Edit your .env file.`);
  }
  return v;
}

export const config = {
  firecrawlApiKey: required('FIRECRAWL_API_KEY'),
  anthropicApiKey: required('ANTHROPIC_API_KEY'),
  googleSheetId: required('GOOGLE_SHEET_ID'),
  googleSheetTab: process.env.GOOGLE_SHEET_TAB || 'Leads',
  googleCredentialsPath: process.env.GOOGLE_APPLICATION_CREDENTIALS || './service-account.json',
  firecrawlRateLimitMs: Number(process.env.FIRECRAWL_RATE_LIMIT_MS || 1500),
  maxPdfsPerFirm: Number(process.env.MAX_PDFS_PER_FIRM || 3),
  claudeModel: process.env.CLAUDE_MODEL || 'claude-sonnet-4-5',
};

export const SEARCH_QUERIES = [
  'RIA new client intake form PDF',
  'registered investment advisor client application PDF',
  'boutique wealth management intake form PDF',
  'fee-only financial planner onboarding PDF',
  'private wealth client questionnaire PDF',
];

export const PATH_PATTERNS = [
  'new-client',
  'onboarding',
  'intake',
  'get-started',
  'forms',
  'resources',
  'become-a-client',
];

export const PDF_FILENAME_HINTS = [
  'intake',
  'application',
  'questionnaire',
  'onboarding',
  'fact-finder',
  'factfinder',
  'new-client',
  'newclient',
  'client-profile',
  'clientprofile',
];

export const WEB_FORM_SIGNATURES = [
  { name: 'Typeform', patterns: ['typeform.com', 'tf-v1-widget'] },
  { name: 'Jotform', patterns: ['jotform.com', 'jotform.io'] },
  { name: 'HubSpot Forms', patterns: ['hsforms.net', 'js.hsforms.net', 'hs-forms-framework'] },
  { name: 'DocuSign', patterns: ['docusign.net', 'powerforms'] },
  { name: 'Calendly', patterns: ['calendly.com', 'calendly-inline-widget', 'calendly-badge-widget'] },
  { name: 'Gravity Forms', patterns: ['gform_wrapper', 'gravityforms', '/gravityforms/'] },
];
