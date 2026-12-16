import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export function preparePages(directory, siteAddress) {
  const site = new URL(siteAddress);
  if (site.protocol !== 'https:' || site.search || site.hash) {
    throw new Error('PAGES_BASE_URL must be an HTTPS site URL without query or fragment.');
  }
  site.pathname = site.pathname.replace(/\/+$/, '') + '/';
  const basePath = site.pathname;
  const index = path.join(directory, 'index.html');
  let html = fs.readFileSync(index, 'utf8');
  if (!/<base href="[^"]*">/.test(html)) throw new Error('Missing base href in built index.html.');
  html = html.replace(/<base href="[^"]*">/, `<base href="${basePath}">`);
  // Deployment base paths may differ from the primary SEO domain. Keep the
  // canonical, sitemap and social image URLs on the configured primary domain.
  fs.writeFileSync(index, html);
  for (const name of ['news', 'objects', 'services', 'sertificate', 'rews', 'contacts']) {
    const file = path.join(directory, `${name}.html`);
    const redirect = fs.readFileSync(file, 'utf8').replace(
      /(url=|href=")(?:\/|\.\/)#/g,
      (_, prefix) => `${prefix}${basePath}#`
    );
    fs.writeFileSync(file, redirect);
  }
  fs.writeFileSync(path.join(directory, '.nojekyll'), '');
  console.log(`Prepared GitHub Pages site: ${site.href}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.env.PAGES_BASE_URL) throw new Error('Set PAGES_BASE_URL from configure-pages output.');
  preparePages(path.resolve('dist/reltech/browser'), process.env.PAGES_BASE_URL);
}
