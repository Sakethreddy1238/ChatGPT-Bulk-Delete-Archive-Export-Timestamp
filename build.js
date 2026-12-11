// Static site builder: src/pages/*.html + config.json -> dist/
//   node build.js
// Each page starts with a JSON block in an HTML comment (title, description,
// path, faq, ...). Body tokens: {{storeUrl}} {{cta}} {{faq}} {{related}}
// {{siteName}} {{author}} {{contactEmail}} {{lastUpdated}} {{version}}
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
const SITE = cfg.siteUrl.replace(/\/$/, '');
// Path the site lives under, e.g. "/chatgpt-bulk-delete" on GitHub Pages
// project sites, or "" on a custom domain. Root-relative links get this prefix.
const BASE = new URL(SITE).pathname.replace(/\/$/, '');
const withBase = html => BASE ? html.replace(/(href|src)="\/(?!\/)/g, `$1="${BASE}/`) : html;

if (/example\.com/.test(SITE)) console.warn('⚠  config.json: set "siteUrl" to your real domain before deploying.');
if (!cfg.contactEmail) console.warn('⚠  config.json: set "contactEmail" (shown on the privacy policy).');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const abs = p => SITE + p;

// ---------- load pages ----------
const pages = fs.readdirSync(path.join(SRC, 'pages')).filter(f => f.endsWith('.html')).map(f => {
  const raw = fs.readFileSync(path.join(SRC, 'pages', f), 'utf8');
  const m = raw.match(/^<!--([\s\S]*?)-->/);
  if (!m) throw new Error(`${f}: missing meta comment`);
  const meta = JSON.parse(m[1]);
  return { file: f, ...meta, body: raw.slice(m[0].length) };
});
const byPath = Object.fromEntries(pages.map(p => [p.path, p]));
const FEATURES = ['/bulk-delete-chatgpt-chats/', '/bulk-archive-chatgpt-chats/', '/export-chatgpt-chat-to-pdf/', '/chatgpt-message-timestamps/'];

// ---------- shared fragments ----------
const css = fs.readFileSync(path.join(SRC, 'assets', 'style.css'), 'utf8').replace(/\s*\n\s*/g, '');
const NAV = [['/bulk-delete-chatgpt-chats/', 'Bulk Delete'], ['/bulk-archive-chatgpt-chats/', 'Bulk Archive'],
  ['/export-chatgpt-chat-to-pdf/', 'Export'], ['/chatgpt-message-timestamps/', 'Timestamps'], ['/#faq', 'FAQ']];

const storeLink = (label, cls = 'btn') =>
  `<a class="${cls}" href="${esc(cfg.storeUrl)}" rel="noopener" target="_blank">${label}</a>`;

const cta = () => `<aside class="ctabox">
  <h2>Clean up your ChatGPT sidebar today</h2>
  <p>Free Chrome extension. No sign-up, no paywall, works in seconds.</p>
  ${storeLink('Add to Chrome, it\'s free')}
</aside>`;

const faqHtml = faq => !faq || !faq.length ? '' : `<section class="faq" id="faq"><h2>Frequently asked questions</h2>
${faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${f.a}</p></details>`).join('\n')}</section>`;

const related = current => `<section><h2>More ways to manage ChatGPT</h2><div class="grid">
${FEATURES.filter(p => p !== current).map(p => byPath[p]).map(p => `<div class="card"><h3>${esc(p.cardTitle)}</h3><p>${esc(p.cardText)}</p>
<a class="more" href="${p.path}">${esc(p.cardLink || 'Read the guide')} →</a></div>`).join('\n')}</div></section>`;

const stripTags = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

function jsonLd(p) {
  const graph = [];
  const app = {
    '@type': 'SoftwareApplication', '@id': abs('/#app'), name: cfg.siteName,
    applicationCategory: 'BrowserApplication', operatingSystem: 'Chrome, Edge, Brave (Chromium browsers)',
    softwareVersion: cfg.version, url: abs('/'), downloadUrl: cfg.storeUrl, installUrl: cfg.storeUrl,
    image: abs('/assets/img/og-image.png'),
    description: byPath['/'].description,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    featureList: ['Bulk delete selected ChatGPT chats', 'Bulk archive selected ChatGPT chats',
      'Export ChatGPT chats to PDF, JSON and TXT', 'Timestamps on every ChatGPT message'],
    author: { '@type': 'Person', name: cfg.author }
  };
  if (p.path === '/') {
    graph.push({ '@type': 'WebSite', '@id': abs('/#website'), url: abs('/'), name: cfg.siteName, inLanguage: 'en' });
    graph.push(app);
  } else if (FEATURES.includes(p.path)) {
    graph.push(app);
  }
  if (p.path !== '/' && p.path !== '/404') {
    graph.push({ '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: abs('/') },
      { '@type': 'ListItem', position: 2, name: p.crumb || p.title, item: abs(p.path) }] });
  }
  if (p.article) {
    graph.push({ '@type': 'Article', headline: p.h1 ? stripTags(p.h1) : p.title, description: p.description,
      image: abs(p.image || '/assets/img/og-image.png'), datePublished: p.published || cfg.lastUpdated,
      dateModified: cfg.lastUpdated, author: { '@type': 'Person', name: cfg.author },
      mainEntityOfPage: abs(p.path), about: { '@id': abs('/#app') } });
  }
  if (p.howto) {
    graph.push({ '@type': 'HowTo', name: p.howto.name, totalTime: p.howto.totalTime,
      tool: [{ '@type': 'HowToTool', name: 'Google Chrome (or another Chromium browser)' }],
      step: p.howto.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s[0], text: s[1], url: abs(p.path) + '#step-' + (i + 1) })) });
  }
  if (p.faq && p.faq.length) {
    graph.push({ '@type': 'FAQPage', mainEntity: p.faq.map(f => ({ '@type': 'Question', name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: stripTags(f.a) } })) });
  }
  return graph.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>` : '';
}

function layout(p, body) {
  const url = p.path === '/404' ? abs('/404.html') : abs(p.path);
  const img = abs(p.ogImage || '/assets/img/og-image.png');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
${p.path === '/404' ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">\n<meta name="robots" content="index, follow, max-image-preview:large">`}
<meta name="author" content="${esc(cfg.author)}">
<meta name="theme-color" content="#050816">
${cfg.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(cfg.googleSiteVerification)}">\n` : ''}${cfg.bingSiteVerification ? `<meta name="msvalidate.01" content="${esc(cfg.bingSiteVerification)}">\n` : ''}<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="${p.article ? 'article' : 'website'}">
<meta property="og:site_name" content="${esc(cfg.siteName)}">
<meta property="og:title" content="${esc(p.ogTitle || p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.ogTitle || p.title)}">
<meta name="twitter:description" content="${esc(p.description)}">
<meta name="twitter:image" content="${img}">
<style>${css}</style>
${jsonLd(p)}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap">
  <a class="brand" href="/"><img src="/assets/favicon.svg" alt="" width="32" height="32">${esc(cfg.shortName)}</a>
  <nav class="nav" aria-label="Main">${NAV.map(([h, t]) => `<a href="${h}"${h === p.path ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
  ${storeLink('Add to Chrome', 'btn sm')}
</div></header>
<main id="main">
${body}
</main>
<footer><div class="wrap">
  <div class="cols">
    <div><a class="brand" href="/"><img src="/assets/favicon.svg" alt="" width="32" height="32">${esc(cfg.siteName)}</a>
      <p style="margin-top:12px">A free Chrome extension to bulk delete, bulk archive and export ChatGPT chats, with timestamps on every message.</p></div>
    <div><h4>Guides</h4><ul>${FEATURES.map(f => `<li><a href="${f}">${esc(byPath[f].crumb)}</a></li>`).join('')}</ul></div>
    <div><h4>Extension</h4><ul><li><a href="${esc(cfg.storeUrl)}" rel="noopener" target="_blank">Chrome Web Store</a></li>
      ${cfg.youtubeUrl ? `<li><a href="${esc(cfg.youtubeUrl)}" rel="noopener" target="_blank">Video demo</a></li>` : ''}
      <li><a href="/privacy-policy/">Privacy policy</a></li></ul></div>
  </div>
  <p class="disc">© ${new Date(cfg.lastUpdated).getFullYear()} ${esc(cfg.author)}. Independent extension, not affiliated with, endorsed by or sponsored by OpenAI. ChatGPT is a trademark of OpenAI.</p>
</div></footer>
</body>
</html>
`;
}

// ---------- build ----------
fs.rmSync(DIST, { recursive: true, force: true });
fs.cpSync(path.join(SRC, 'assets'), path.join(DIST, 'assets'), { recursive: true, filter: s => !s.endsWith('style.css') });

for (const p of pages) {
  const body = p.body
    .replace(/\{\{cta\}\}/g, cta())
    .replace(/\{\{faq\}\}/g, faqHtml(p.faq))
    .replace(/\{\{related\}\}/g, related(p.path))
    .replace(/\{\{storeUrl\}\}/g, esc(cfg.storeUrl))
    .replace(/\{\{storeButton\}\}/g, storeLink('Add to Chrome, it\'s free'))
    .replace(/\{\{siteName\}\}/g, esc(cfg.siteName))
    .replace(/\{\{author\}\}/g, esc(cfg.author))
    .replace(/\{\{contactEmail\}\}/g, cfg.contactEmail ? `<a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a>` : 'the support link on our Chrome Web Store page')
    .replace(/\{\{lastUpdated\}\}/g, new Date(cfg.lastUpdated).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }))
    .replace(/\{\{version\}\}/g, esc(cfg.version));
  const left = body.match(/\{\{\w+\}\}/);
  if (left) throw new Error(`${p.file}: unknown token ${left[0]}`);
  const out = p.path === '/404' ? path.join(DIST, '404.html') : path.join(DIST, p.path, 'index.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, withBase(layout(p, body)));
  if (p.title.length > 62) console.warn(`⚠  ${p.file}: title is ${p.title.length} chars (keep ≤ 60)`);
  if (p.description.length > 160) console.warn(`⚠  ${p.file}: description is ${p.description.length} chars (keep ≤ 160)`);
}

const indexable = pages.filter(p => p.path !== '/404');
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexable.map(p => `  <url><loc>${abs(p.path)}</loc><lastmod>${cfg.lastUpdated}</lastmod></url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(DIST, '.nojekyll'), '');
// Files in src/static/ are copied as-is to the site root (e.g. Google's
// googleXXXXXXXX.html verification file).
if (fs.existsSync(path.join(SRC, 'static'))) fs.cpSync(path.join(SRC, 'static'), DIST, { recursive: true, filter: s => path.basename(s) !== 'README.txt' });
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`);
fs.writeFileSync(path.join(DIST, 'llms.txt'), `# ${cfg.siteName}\n\n> ${byPath['/'].description}\n\nInstall: ${cfg.storeUrl}\n\n## Guides\n${indexable.map(p => `- [${p.title}](${abs(p.path)}): ${p.description}`).join('\n')}\n`);
console.log(`built ${pages.length} pages -> dist/`);
