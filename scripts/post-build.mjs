import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const distHeadersPath = path.join(distDir, '_headers');
const publicHeadersPath = path.resolve('public/_headers');

console.log('[post-build] Processing Cloudflare headers and cleanup...');

// 1. Copy public/_headers to dist/_headers with /chapter22 prefix
if (fs.existsSync(publicHeadersPath)) {
  const content = fs.readFileSync(publicHeadersPath, 'utf-8');
  const lines = content.split('\n');
  const transformedLines = lines.map(line => {
    // If line starts with a route rule (e.g. /* or /_astro/*)
    if (line.startsWith('/')) {
      return `/chapter22${line}`;
    }
    return line;
  });

  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }

  fs.writeFileSync(distHeadersPath, transformedLines.join('\n'));
  console.log('✓ Created dist/_headers with /chapter22 route rules');
}

// 2. Ensure NO robots.txt or sitemap.xml in dist/ root
const rootRobots = path.join(distDir, 'robots.txt');
const rootSitemap = path.join(distDir, 'sitemap.xml');

if (fs.existsSync(rootRobots)) {
  fs.unlinkSync(rootRobots);
  console.log('✓ Removed dist/robots.txt (reserved for main site)');
}

if (fs.existsSync(rootSitemap)) {
  fs.unlinkSync(rootSitemap);
  console.log('✓ Removed dist/sitemap.xml (reserved for main site)');
}

console.log('[post-build] Post-build completed successfully.');

// 3. Prerender / search-intent guard: fail the build, never deploy a shell
const indexPath = path.join(distDir, 'chapter22', 'index.html');
if (!fs.existsSync(indexPath)) throw new Error('[guard] dist/chapter22/index.html missing');
const html = fs.readFileSync(indexPath, 'utf-8');
const faqs = JSON.parse(fs.readFileSync(path.resolve('src/data/faqs.json'), 'utf-8'));
const required = ['進階探勘教育','登山探勘','探勘是什麼','無路探勘','獸徑判斷','進階登山','本章重點速覽','領隊現場','常見問題'];
for (const k of required) if (!html.includes(k)) throw new Error(`[guard] missing key phrase: ${k}`);
if (faqs.length !== 11) throw new Error(`[guard] FAQ count ${faqs.length} !== 11`);
for (const f of faqs) {
  const count = html.split(f.q).length - 1;
  if (count < 2) throw new Error(`[guard] FAQ not in both visible and schema: ${f.q}`);
}
if ((html.split('FAQPage').length - 1) !== 1) throw new Error('[guard] FAQPage must appear exactly once');
if ((html.split('常見問題').length - 1) !== 1) throw new Error('[guard] 常見問題 heading duplicated');
if ((html.split('本章重點速覽').length - 1) !== 1) throw new Error('[guard] 本章重點速覽 duplicated');
const h1Idx = html.indexOf('<h1');
const summaryIdx = html.indexOf('本章重點速覽');
if (!(h1Idx >= 0 && summaryIdx > h1Idx)) throw new Error('[guard] 速覽 must be below H1/chapter body');
if (html.includes('"/assets/') || html.includes("'/assets/")) throw new Error('[guard] root /assets/ reference found');
if (!html.includes('/chapter22/_astro/')) throw new Error('[guard] assets not under /chapter22/_astro/');
console.log('✓ Prerender guard passed: keywords, FAQ 11 same-source, 速覽 below H1, assets path OK');
