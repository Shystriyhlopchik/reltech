import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {parse} from 'parse5';
import {root, site, absolute, projectPath, escape} from './seo.mjs';
import {projectVoltage} from './project-voltage.mjs';
import {preparePages} from './prepare-pages.mjs';

const directory = path.join(root,'dist/reltech/browser');
const data = JSON.parse(fs.readFileSync(path.join(root,'src/content/legacy-content.json'),'utf8'));
const walk = node => [node,...(node.childNodes || []).flatMap(walk)];
const attr = (node,key) => node.attrs?.find(attr=>attr.name===key)?.value;
const text = node => (node.value || '') + (node.childNodes || []).map(text).join('');
const index = fs.readFileSync(path.join(directory,'index.html'),'utf8');
const publicationBase = new URL(attr(walk(parse(index)).find(node=>node.tagName==='base'),'href'),'https://preview.invalid/');
const documents = new Map();
function verifyLinks(document, relative, deploymentBase) {
  const actualUrl = new URL(relative === 'index.html' ? '' : relative,deploymentBase);
  const base = new URL(attr(document.find(node=>node.tagName==='base'),'href') || './',actualUrl);
  for (const node of document.filter(node=>['a','link','img','script'].includes(node.tagName))) {
    const value = attr(node,'href') || attr(node,'src');
    if (!value || /^(tel:|mailto:|data:)/.test(value)) continue;
    const target = new URL(value,base);
    if (target.origin !== deploymentBase.origin) continue;
    assert.ok(target.href.startsWith(deploymentBase.href),`Link escapes publication path: ${relative} -> ${value}`);
    const targetPath = target.pathname.slice(deploymentBase.pathname.length) || 'index.html';
    assert.ok(fs.existsSync(path.join(directory,decodeURIComponent(targetPath))),`Broken local link: ${relative} -> ${value}`);
  }
}
const sitemap = fs.readFileSync(path.join(directory,'sitemap.xml'),'utf8');
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1]);
assert.equal(urls.length,55,'Home, 46 projects, 6 services and 2 materials must be in the sitemap');
assert.equal(new Set(urls).size,urls.length,'Duplicate URLs in sitemap');
assert.ok(!sitemap.includes('<lastmod>'),'Do not invent modification dates');
const titles = new Set();
for (const url of urls) {
  assert.ok(url.startsWith(site.url) && !new URL(url).hash,`Non-primary or fragment URL in sitemap: ${url}`);
  const relative = url.slice(site.url.length) || 'index.html';
  const html = fs.readFileSync(path.join(directory,relative),'utf8');
  const document = walk(parse(html));
  documents.set(relative,document);
  const tags = name => document.filter(node=>node.tagName===name);
  assert.equal(tags('h1').length,1,`Expected one H1: ${relative}`);
  const title = text(tags('title')[0]);
  assert.ok(title && !titles.has(title),`Missing or duplicate title: ${relative}`);
  titles.add(title);
  const descriptions = tags('meta').filter(node=>attr(node,'name')==='description');
  assert.equal(descriptions.length,1,`Missing or duplicate description: ${relative}`);
  assert.ok(attr(descriptions[0],'content').length > 40,`Empty description: ${relative}`);
  const canonical = tags('link').filter(node=>attr(node,'rel')==='canonical');
  assert.equal(canonical.length,1,`Expected one canonical: ${relative}`);
  assert.equal(attr(canonical[0],'href'),url,`Wrong canonical: ${relative}`);
  assert.equal(attr(tags('meta').find(node=>attr(node,'property')==='og:url'),'content'),url);
  assert.equal(attr(tags('meta').find(node=>attr(node,'property')==='og:image'),'content'),absolute(site.socialImage));
  assert.ok(!tags('meta').some(node=>attr(node,'name')==='robots' && attr(node,'content').includes('noindex')),`Indexable page marked noindex: ${relative}`);
  for (const script of tags('script').filter(node=>attr(node,'type')==='application/ld+json')) {
    const schema = JSON.parse(text(script));
    assert.equal(schema['@context'],'https://schema.org');
    assert.ok(schema['@graph'].some(item=>item['@type']==='Organization' && item.email===data.contact.email));
    assert.ok(!/aggregateRating|ratingValue|reviewCount/.test(text(script)),'Do not fabricate ratings');
  }
  verifyLinks(document,relative,publicationBase);
}
assert.ok(index.includes('<rt-root>') && index.includes('id="hero-title"') && index.includes('id="services-title"'),'Initial HTML must contain the actual landing, without executing JavaScript');
assert.ok(!index.includes('<rt-root></rt-root>'));
assert.equal((index.match(/class="catalog-card"/g)||[]).length,data.projects.length);
for (const project of data.projects) {
  const pathname = projectPath(project);
  assert.ok(index.includes(`href="${pathname}"`),`Project not reachable via a crawlable link: ${pathname}`);
  const page = fs.readFileSync(path.join(directory,pathname),'utf8');
  assert.ok(page.includes(escape(projectVoltage(project))));
  for (const paragraph of project.paragraphs) assert.ok(page.includes(escape(paragraph)),`Lost project text: ${pathname}`);
}
assert.ok(fs.readFileSync(path.join(directory,'robots.txt'),'utf8').includes(`Sitemap: ${absolute('sitemap.xml')}`));
assert.ok(!urls.includes(absolute('privacy.html')));
assert.ok(fs.readFileSync(path.join(directory,'privacy.html'),'utf8').includes('noindex,follow'));
assert.ok(fs.readFileSync(path.join(directory,'404.html'),'utf8').includes('noindex,follow'));
// Subdirectory publication must keep the primary domain and the static HTML.
const testDir = fs.mkdtempSync(path.join(root,'.angular/seo-'));
for (const name of ['index','news','objects','services','sertificate','rews','contacts']) fs.copyFileSync(path.join(directory,`${name}.html`),path.join(testDir,`${name}.html`));
preparePages(testDir,'https://shystriyhlopchik.github.io/reltech/');
const prepared = fs.readFileSync(path.join(testDir,'index.html'),'utf8');
assert.ok(prepared.includes('<base href="/reltech/">'));
assert.ok(prepared.includes(`rel="canonical" href="${site.url}"`));
assert.ok(prepared.includes(`content="${absolute(site.socialImage)}"`));
assert.ok(prepared.includes('id="hero-title"'));
const subdirectoryBase = new URL('https://preview.invalid/reltech/');
verifyLinks(walk(parse(prepared)),'index.html',subdirectoryBase);
for (const [relative,document] of documents) if (relative !== 'index.html') verifyLinks(document,relative,subdirectoryBase);
for (const name of fs.readdirSync(testDir)) fs.unlinkSync(path.join(testDir,name));
fs.rmdirSync(testDir);
console.log(`PASS: ${urls.length} indexable static pages, unique titles/H1/canonical, structured data, crawlable links, 46 complete project texts, sitemap, robots, privacy/404 and GitHub Pages base path.`);
