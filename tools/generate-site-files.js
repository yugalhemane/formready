import { readFile, writeFile } from 'node:fs/promises';
import { presets } from '../src/data/presets.js';
import { toolCategories, tools } from '../src/data/tools.js';

const config = JSON.parse(await readFile('site.config.json', 'utf8'));
const base = config.siteUrl.replace(/\/$/, '');
const routes = [
  '', 'exam-pack', 'pricing', 'about', 'contact', 'privacy-policy', 'terms', 'disclaimer',
  'tool/custom', 'tool/pdf', ...presets.map((preset) => `tool/${preset.id}`),
  'tools', ...toolCategories.map((category) => `tools/category/${category.id}`),
  ...tools.filter((tool) => tool.path.startsWith('/tools/')).map((tool) => tool.path.slice(1)),
];
const uniqueRoutes = [...new Set(routes)];
const urls = uniqueRoutes.map((route) => `<url><loc>${base}/${route}</loc></url>`).join('');
const adsenseAdsTxtId = config.adsensePublisherId?.replace(/^ca-/, '');

await writeFile('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
await writeFile('public/robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${base}/sitemap.xml\n`);
await writeFile('public/ads.txt', adsenseAdsTxtId ? `google.com, ${adsenseAdsTxtId}, DIRECT, f08c47fec0942fa0\n` : '# Configure adsensePublisherId in site.config.json after AdSense approval.\n');
console.log(`Generated SEO files for ${uniqueRoutes.length} routes at ${base}`);
