import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {projectTitle, projectVoltage} from './project-voltage.mjs';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const site = JSON.parse(fs.readFileSync(path.join(root, 'src/content/site.json'), 'utf8'));
const origin = new URL(site.url);
if (origin.protocol !== 'https:' || origin.search || origin.hash || origin.username || origin.password || !site.url.endsWith('/')) {
  throw new Error('site.url must be an absolute HTTPS URL ending in /, without credentials, query or fragment.');
}
export const absolute = relative => new URL(relative, origin).href;
export const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const transliteration = 'а:a,б:b,в:v,г:g,д:d,е:e,ё:e,ж:zh,з:z,и:i,й:y,к:k,л:l,м:m,н:n,о:o,п:p,р:r,с:s,т:t,у:u,ф:f,х:kh,ц:ts,ч:ch,ш:sh,щ:shch,ъ:,ы:y,ь:,э:e,ю:yu,я:ya';
const letters = Object.fromEntries(transliteration.split(',').map(pair => pair.split(':')));
const slug = text => [...text.toLowerCase()].map(c => letters[c] ?? c).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90).replace(/-$/, '');
export const projectPath = project => `projects/${project.id}-${slug(project.title)}.html`;
export const servicePath = id => `services/${id}.html`;
export const articlePath = id => `articles/${id}.html`;
const json = value => JSON.stringify(value).replace(/</g, '\\u003c');
export function metadata({title, description, url = site.url, type = 'website', noindex = false, schema}) {
  return `<title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="robots" content="${noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large'}">
  <link rel="canonical" href="${escape(url)}">
  <meta property="og:site_name" content="${escape(site.name)}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:type" content="${type}">
  <meta property="og:locale" content="ru_RU">
  <meta property="og:url" content="${escape(url)}">
  <meta property="og:image" content="${absolute(site.socialImage)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="НПП РелТех — тематическая визуализация энергетического оборудования">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escape(title)}">
  <meta name="twitter:description" content="${escape(description)}">
  <meta name="twitter:image" content="${absolute(site.socialImage)}">
  ${schema ? `<script type="application/ld+json">${json(schema)}</script>` : ''}`;
}
const organization = contact => ({
  '@type': 'Organization', '@id': absolute('#organization'), name: site.name, legalName: contact.legalName,
  url: site.url, logo: absolute('assets/brand/site-logo-trim.png'), telephone: contact.phone.replace(/[^\d+]/g, ''),
  email: contact.email, taxID: contact.inn,
  address: {'@type': 'PostalAddress', addressCountry: 'RU', addressRegion: 'Чувашская Республика — Чувашия', addressLocality: 'деревня Сарабакасы', streetAddress: 'ул. Первомайская, д. 1А, каб. 3'}
});
const breadcrumbs = (title, url, section, anchor) => ({
  '@type':'BreadcrumbList', itemListElement: [
    {'@type':'ListItem', position:1, name:site.name, item:site.url},
    {'@type':'ListItem', position:2, name:section, item:absolute(`#${anchor}`)},
    {'@type':'ListItem', position:3, name:title, item:url}
  ]
});
function staticPage({title, description, pathname, heading, section, anchor, body, contact, schema = []}) {
  const url = absolute(pathname);
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><base href="../"><meta name="viewport" content="width=device-width,initial-scale=1">
  ${metadata({title, description, url, schema:{'@context':'https://schema.org','@graph':[
    organization(contact), {'@type':'WebPage','@id':url,name:heading,url,inLanguage:'ru-RU',description,about:{'@id':absolute('#organization')}},
    breadcrumbs(heading,url,section,anchor), ...schema
  ]}})}<meta name="theme-color" content="#14283a"><link rel="icon" href="assets/brand/site-symbol.png"><link rel="stylesheet" href="content.css"></head><body>
  <a class="skip-link" href="${escape(pathname)}#main">Перейти к содержимому</a>
  <header class="content-header"><a class="content-brand" href="./" aria-label="НПП РелТех — на главную"><img src="assets/brand/site-logo-trim.png" alt="НПП РелТех" width="2420" height="475"></a><a href="./#contacts">Обсудить проект</a></header>
  <main class="content-main" id="main"><nav class="content-breadcrumbs" aria-label="Хлебные крошки"><a href="./">Главная</a><span>/</span><a href="./#${anchor}">${section}</a></nav><h1>${escape(heading)}</h1>${body}<a class="content-back" href="./#${anchor}">Вернуться в раздел «${section}»</a></main>
  <footer class="content-footer"><strong>${escape(site.name)}</strong><a href="tel:${contact.phone.replace(/[^\d+]/g,'')}">${escape(contact.phone)}</a><a href="mailto:${escape(contact.email)}">${escape(contact.email)}</a><a href="privacy.html">Политика конфиденциальности</a></footer></body></html>`;
}
export function generateSeo(data, groups, landing) {
  const publicDir = path.join(root, 'public');
  const pages = [];
  const writePage = (pathname, html) => {
    fs.mkdirSync(path.dirname(path.join(publicDir, pathname)), {recursive:true});
    fs.writeFileSync(path.join(publicDir, pathname), html);
    pages.push(pathname);
  };
  for (const project of data.projects) {
    const heading = projectTitle(project);
    const description = `${heading}. ${project.location}. Класс напряжения: ${projectVoltage(project)}. ${project.years}. Состав выполненных работ из опыта команды НПП «РелТех».`;
    writePage(projectPath(project), staticPage({title:`${heading} — опыт команды НПП «РелТех»`, description, pathname:projectPath(project), heading,section:'Объекты',anchor:'projects',contact:data.contact,
      body:`<p class="content-eyebrow">${escape(project.category)} · Опыт команды</p><dl class="content-facts"><div><dt>Класс напряжения</dt><dd>${escape(projectVoltage(project))}</dd></div><div><dt>Местоположение</dt><dd>${escape(project.location)}</dd></div><div><dt>Годы работ</dt><dd>${escape(project.years)}</dd></div></dl>${project.voltageNote ? `<p class="content-note">${escape(project.voltageNote)}</p>`:''}<section><h2>Выполненные работы</h2>${project.paragraphs.map(p=>`<p>${escape(p)}</p>`).join('')}</section>`
    }));
  }
  for (const [id,heading,sub,indices] of groups) {
    const pathname = servicePath(id);
    const description = `${heading}: ${sub.toLowerCase()}. Работы НПП «РелТех» на подстанциях и промышленных объектах. Чебоксары, география работ — Россия.`;
    writePage(pathname, staticPage({title:`${heading} — услуги НПП «РелТех»`,description,pathname,heading,section:'Услуги',anchor:'services',contact:data.contact,
      body:`<p class="content-lead">${escape(sub)}</p><p>Выполняем отдельные этапы и комплекс работ. Состав решений определяем по техническому заданию и условиям объекта.</p><section><h2>Состав работ</h2><ul>${indices.map(i=>`<li>${escape(data.services[i])}</li>`).join('')}</ul></section><p>Работаем с оборудованием Siemens, ABB, Schneider Electric, ЭКРА, Бреслер, Релематика, ДЭП, TOPAZ, ЧЭАЗ, Alstom, GE, ProSoft, РАДИУС и AREVA.</p><p><a href="./#projects">Объекты из опыта команды</a></p>`,
      schema:[{'@type':'Service',name:heading,serviceType:heading,url:absolute(pathname),provider:{'@id':absolute('#organization')},areaServed:{'@type':'Country',name:'Россия'}}]
    }));
  }
  for (const match of landing.matchAll(/<article data-article-details="([a-z-]+)">([\s\S]*?)<\/article>/g)) {
    const [,id,html] = match;
    const heading = html.match(/<h2>(.*?)<\/h2>/)?.[1];
    if (!heading) throw new Error(`Missing article heading: ${id}`);
    const description = html.match(/<p class="lead">(.*?)<\/p>/)?.[1] || heading;
    const body = html.replace(/<h2>.*?<\/h2>/, '').replaceAll('href="#contacts"','href="./#contacts"').replaceAll('href="#services"','href="./#services"');
    writePage(articlePath(id), staticPage({title:`${heading} — НПП «РелТех»`,description,pathname:articlePath(id),heading,section:'Материалы',anchor:'news',body,contact:data.contact}));
  }
  const serviceCatalog = {'@type':'OfferCatalog',name:'Компетенции и состав работ',itemListElement:groups.map(([id,name])=>({'@type':'Offer',itemOffered:{'@type':'Service',name,url:absolute(servicePath(id)),provider:{'@id':absolute('#organization')}}}))};
  const schema = {'@context':'https://schema.org','@graph':[
    {...organization(data.contact),hasOfferCatalog:serviceCatalog},
    {'@type':'WebSite','@id':absolute('#website'),url:site.url,name:site.name,inLanguage:'ru-RU',publisher:{'@id':absolute('#organization')}},
    {'@type':'WebPage','@id':absolute('#webpage'),url:site.url,name:site.title,description:site.description,inLanguage:'ru-RU',isPartOf:{'@id':absolute('#website')},about:{'@id':absolute('#organization')}}
  ]};
  const index = fs.readFileSync(path.join(root,'src/index.template.html'),'utf8').replace('{{SEO_HEAD}}',metadata({...site,schema}));
  fs.writeFileSync(path.join(root,'src/index.html'),index);
  let privacy = fs.readFileSync(path.join(publicDir,'privacy.html'),'utf8');
  privacy = privacy.replace('</head>',`${metadata({title:'Политика конфиденциальности — НПП «РелТех»',description:'Политика обработки персональных данных НПП «РелТех».',url:absolute('privacy.html'),noindex:true}).replace(/<title>[\s\S]*?<\/title>|<meta name="description"[^>]*>/g,'').trim()}</head>`);
  fs.writeFileSync(path.join(publicDir,'privacy.html'),privacy);
  fs.writeFileSync(path.join(publicDir,'robots.txt'),`User-agent: *\nAllow: /\n\nSitemap: ${absolute('sitemap.xml')}\n`);
  fs.writeFileSync(path.join(publicDir,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['',...pages].map(p=>`  <url><loc>${escape(absolute(p))}</loc></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(publicDir,'404.html'),`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><title>Страница не найдена — НПП «РелТех»</title></head><body><main><h1>Страница не найдена</h1><p>Адрес мог измениться.</p><a href="${site.url}">Перейти на главную НПП «РелТех»</a></main></body></html>`);
  console.log(`SEO prepared: ${pages.length} static content pages, sitemap and robots for ${site.url}`);
}

export function prerenderLanding(directory) {
  const indexPath = path.join(directory,'index.html');
  let html = fs.readFileSync(indexPath,'utf8');
  // Angular CLI hashes CSS resources; preload the same font that the CSS uses.
  const styles = [...html.matchAll(/<link[^>]*href="([^"]+\.css)"[^>]*>/g)]
    .map(match=>path.join(directory,match[1])).filter(file=>fs.existsSync(file));
  const font = styles.map(file=>fs.readFileSync(file,'utf8').match(/url\(["']?([^\s"')]*Manrope-Variable[^\s"')]*\.ttf)["']?\)/)?.[1]).find(Boolean);
  if (font) html = html.replace(/(<link rel="preload" href=")[^"]+(" as="font")/,`$1${font}$2`);
  // The same HTML is used for visitors and crawlers; Angular mounts its matching
  // template into this host when JS loads. No crawler-specific rendering.
  const landing = fs.readFileSync(path.join(root,'src/app/landing.generated.html'),'utf8');
  if (!html.includes('<rt-root></rt-root>')) throw new Error('Expected an empty Angular host before static rendering.');
  html = html.replace('<rt-root></rt-root>',`<rt-root>${landing}</rt-root>`);
  fs.writeFileSync(indexPath,html);
}
