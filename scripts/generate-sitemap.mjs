import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = 'https://amazon-hike.com';
const BASE_PATH = '/chapter22';
const TODAY = new Date().toISOString().split('T')[0];

// 章節頁：只收錄「已有全文」的章節；本文只有 TODO 註解的草稿章節不放進 sitemap（頁面本身也會 noindex）
const chaptersDir = 'src/content/chapters';
const publishedChapterRoutes = fs
  .readdirSync(chaptersDir)
  .filter((f) => f.endsWith('.md'))
  .sort()
  .filter((f) => {
    const raw = fs.readFileSync(path.join(chaptersDir, f), 'utf-8');
    const body = raw.replace(/^---[\s\S]*?\n---/, '').replace(/<!--[\s\S]*?-->/g, '').trim();
    return body.length > 0;
  })
  .map((f) => `/curriculum/${f.replace(/\.md$/, '')}/`);

// All indexable pages (excluding progress)
const indexableRoutes = [
  '/',
  '/curriculum/',
  ...publishedChapterRoutes,
  '/cases/',
  '/practice/',
  '/diagnostic/',
  '/methodology/',
  '/knowledge/',
];

const xmlEntries = indexableRoutes.map(route => {
  const loc = `${SITE_URL}${BASE_PATH}${route}`;
  const priority = route === '/' ? '1.0' : (route.startsWith('/curriculum/') ? '0.8' : '0.7');
  return `  <url>
    <loc>${loc}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
  </url>`;
}).join('\n');

const sitemapContent = `<?xml version="1.0" encoding="UTF-8"?>
<!-- 亞馬遜國家山岳協會 第 22 章 Chapter 22 Sitemap 條目片段 -->
<!-- 請將以下內容合併至 https://amazon-hike.com/sitemap.xml -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlEntries}
</urlset>
`;

// Write to public/
fs.writeFileSync('public/chapter22-sitemap-entries.xml', sitemapContent);
console.log('✓ Created public/chapter22-sitemap-entries.xml');

// Write to dist/chapter22/ if dist exists or dist/chapter22 exists
if (fs.existsSync('dist/chapter22')) {
  fs.writeFileSync('dist/chapter22/chapter22-sitemap-entries.xml', sitemapContent);
  console.log('✓ Created dist/chapter22/chapter22-sitemap-entries.xml');
} else if (fs.existsSync('dist')) {
  fs.mkdirSync('dist/chapter22', { recursive: true });
  fs.writeFileSync('dist/chapter22/chapter22-sitemap-entries.xml', sitemapContent);
  console.log('✓ Created dist/chapter22/chapter22-sitemap-entries.xml');
}
