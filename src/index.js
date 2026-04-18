import pLimit from 'p-limit';
import {
  config,
  SEARCH_QUERIES,
  PATH_PATTERNS,
  PDF_FILENAME_HINTS,
  WEB_FORM_SIGNATURES,
} from './config.js';
import { search, mapSite, scrape } from './firecrawl.js';
import { analyzePdf } from './analyze.js';
import { appendRows } from './sheets.js';
import {
  domainOf,
  isAcceptableFirmHost,
  normalizeHomepage,
  firmNameFromHost,
  pdfLooksLikeIntake,
  pathMatchesPatterns,
  dedupe,
} from './util.js';

function parseArgs() {
  const args = process.argv.slice(2);
  const out = { limit: null };
  for (const a of args) {
    const m = a.match(/^--limit=(\d+)$/);
    if (m) out.limit = Number(m[1]);
  }
  return out;
}

async function discoverFirmHosts() {
  const hosts = new Set();
  for (const q of SEARCH_QUERIES) {
    console.log(`search: ${q}`);
    const urls = await search(q, { limit: 15 });
    for (const u of urls) {
      const h = domainOf(u);
      if (h && isAcceptableFirmHost(h)) hosts.add(h);
    }
  }
  return Array.from(hosts);
}

function detectWebFormInHtml(html) {
  if (!html) return null;
  const lc = html.toLowerCase();
  for (const sig of WEB_FORM_SIGNATURES) {
    if (sig.patterns.some((p) => lc.includes(p))) return sig.name;
  }
  return null;
}

async function findCandidatePages(host) {
  const home = normalizeHomepage(host);
  const links = await mapSite(home);
  const onSite = links.filter((u) => domainOf(u) === host || domainOf(u) === `www.${host}` || `www.${domainOf(u)}` === host);
  const matched = onSite.filter((u) => pathMatchesPatterns(u, PATH_PATTERNS));
  return { home, links: onSite, candidates: dedupe([home, ...matched]).slice(0, 8) };
}

async function inspectFirm(host) {
  const result = {
    host,
    firmName: firmNameFromHost(host),
    websiteUrl: normalizeHomepage(host),
    webAlternative: null,
    pdfs: [],
    error: null,
  };
  try {
    const { candidates, links } = await findCandidatePages(host);

    for (const pageUrl of candidates) {
      const page = await scrape(pageUrl);
      if (!page) continue;
      const html = page.html || page.rawHtml || '';
      if (!result.webAlternative) {
        result.webAlternative = detectWebFormInHtml(html);
      }
      const pageLinks = page.links || [];
      for (const l of pageLinks) {
        if (pdfLooksLikeIntake(l, PDF_FILENAME_HINTS)) result.pdfs.push(l);
      }
    }

    for (const l of links) {
      if (pdfLooksLikeIntake(l, PDF_FILENAME_HINTS)) result.pdfs.push(l);
    }
    result.pdfs = dedupe(result.pdfs).slice(0, config.maxPdfsPerFirm);
  } catch (e) {
    result.error = e.message;
  }
  return result;
}

async function qualifyFirm(insp) {
  const rows = [];
  if (insp.error) {
    rows.push({
      firmName: insp.firmName,
      websiteUrl: insp.websiteUrl,
      pdfUrl: '',
      pageCount: 0,
      fieldCount: 0,
      hasWebAlternative: false,
      qualified: false,
      notes: `error: ${insp.error}`,
    });
    return rows;
  }
  if (insp.pdfs.length === 0) {
    rows.push({
      firmName: insp.firmName,
      websiteUrl: insp.websiteUrl,
      pdfUrl: '',
      pageCount: 0,
      fieldCount: 0,
      hasWebAlternative: Boolean(insp.webAlternative),
      qualified: false,
      notes: insp.webAlternative
        ? `No intake PDF found; web form present (${insp.webAlternative})`
        : 'No intake-looking PDF found',
    });
    return rows;
  }
  const hasWeb = Boolean(insp.webAlternative);
  if (hasWeb) {
    rows.push({
      firmName: insp.firmName,
      websiteUrl: insp.websiteUrl,
      pdfUrl: insp.pdfs[0],
      pageCount: 0,
      fieldCount: 0,
      hasWebAlternative: true,
      qualified: false,
      notes: `Skipped: web form alternative detected (${insp.webAlternative})`,
    });
    return rows;
  }
  for (const pdfUrl of insp.pdfs) {
    try {
      const a = await analyzePdf(pdfUrl);
      const qualified = a.isIntakeForm && a.pageCount >= 2 && a.fieldCount >= 5;
      rows.push({
        firmName: insp.firmName,
        websiteUrl: insp.websiteUrl,
        pdfUrl,
        pageCount: a.pageCount,
        fieldCount: a.fieldCount,
        hasWebAlternative: false,
        qualified,
        notes: `${a.documentType}: ${a.notes}`,
      });
    } catch (e) {
      rows.push({
        firmName: insp.firmName,
        websiteUrl: insp.websiteUrl,
        pdfUrl,
        pageCount: 0,
        fieldCount: 0,
        hasWebAlternative: false,
        qualified: false,
        notes: `analyze error: ${e.message}`,
      });
    }
  }
  return rows;
}

async function main() {
  const { limit } = parseArgs();
  console.log(`mode: ${limit ? `TEST (limit=${limit})` : 'FULL'}`);

  const hosts = await discoverFirmHosts();
  console.log(`discovered ${hosts.length} candidate firm domains`);
  const targets = limit ? hosts.slice(0, limit) : hosts;
  console.log(`processing ${targets.length} domains`);

  const limiter = pLimit(2);
  const inspections = await Promise.all(
    targets.map((h, i) =>
      limiter(async () => {
        console.log(`[${i + 1}/${targets.length}] inspect ${h}`);
        const r = await inspectFirm(h);
        console.log(`  → pdfs=${r.pdfs.length} web=${r.webAlternative || 'none'}${r.error ? ` err=${r.error}` : ''}`);
        return r;
      })
    )
  );

  const allRows = [];
  for (let i = 0; i < inspections.length; i++) {
    const insp = inspections[i];
    console.log(`[${i + 1}/${inspections.length}] qualify ${insp.host}`);
    const rows = await qualifyFirm(insp);
    allRows.push(...rows);
  }

  const qualifiedCount = allRows.filter((r) => r.qualified).length;
  console.log(`writing ${allRows.length} rows (${qualifiedCount} qualified) to sheet…`);
  await appendRows(allRows);
  console.log('done.');
  console.log(JSON.stringify({ total: allRows.length, qualified: qualifiedCount }, null, 2));
}

main().catch((e) => {
  console.error('FATAL:', e.stack || e.message);
  process.exit(1);
});
