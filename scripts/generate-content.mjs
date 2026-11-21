import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=JSON.parse(fs.readFileSync(path.join(root,'src/content/legacy-content.json'),'utf8'));
const esc=s=>String(s).replace(/[&<>"'@]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','@':'&#64;'}[c]));
const groups=[
 ['protection','Релейная защита и автоматика','РЗА · ПА · Вторичные цепи',[0,1,2,3,4,21]],
 ['automation','Автоматизация и телемеханика','АСУ ТП · SCADA · Протоколы связи',[23]],
 ['documentation','Проектирование и обследования','От исходных данных до рабочей документации',[6,7]],
 ['projects','Поставка и электромонтаж','Оборудование · Кабельные системы · Комплектующие',[5,8,19,20]],
 ['installation','Шеф-монтаж оборудования','КРУ · Трансформаторные подстанции · Выключатели',[9,10,11,12,13,14,15,16]],
 ['commissioning','Диагностика и комплексная наладка','Силовые трансформаторы · Ремонт · Пусконаладка',[17,18,22,24]]
];
const services=groups.map(([icon,title,sub,indices])=>`<details class="service-item"><summary><img class="service-icon" src="assets/icons/${icon}.svg" alt="" width="31" height="31" loading="lazy"><span class="service-heading"><strong>${esc(title)}</strong><small>${esc(sub)}</small></span><span class="service-plus" aria-hidden="true">+</span></summary><div class="service-content"><ul>${indices.map(i=>`<li>${esc(data.services[i])}</li>`).join('')}</ul></div></details>`).join('');
const projectImage=(p,detail=false)=>{
 const srcset=[480,960,1536].map(w=>`${p.image.replace('-960.webp',`-${w}.webp`)} ${w}w`).join(', ');
 return `<img src="${p.image}" srcset="${srcset}" sizes="${detail?'(max-width: 760px) 100vw, 480px':'(max-width: 760px) 90vw, 420px'}" alt="${esc(p.category)} — тематическая иллюстрация" loading="lazy" decoding="async" width="1536" height="1024">`;
};
const projectCard=(p,featured=false)=>`<button class="${featured?'project-card':'catalog-card'}" type="button" data-project="${p.id}" data-category="${esc(p.category)}"><div class="project-image">${projectImage(p)}<span class="image-caption">Тематическая иллюстрация</span><span class="project-open" aria-hidden="true">↗</span></div><div class="project-meta"><span>${esc(p.category)}</span><span>${esc(p.years)}</span></div><h3>${esc(p.title)}</h3><p>${esc(p.location)}</p></button>`;
const gallery=(records,group)=>records.map((d,i)=>`<button type="button" class="document-card" data-document-group="${group}" data-document-index="${i}" data-original="${d.original}" data-title="${esc(d.title)}"><span class="document-paper"><img src="${d.thumb}" alt="${esc(d.title)}" width="500" height="700" loading="lazy"><span class="document-zoom" aria-hidden="true">↗</span></span><span class="document-title">${esc(d.title)}</span></button>`).join('');
const details=data.projects.map(p=>`<article data-project-details="${p.id}"><div class="project-detail-image">${projectImage(p,true)}<span class="image-caption">Тематическая иллюстрация</span></div><div class="project-detail-copy"><p class="eyebrow">Опыт команды / ${esc(p.location)}</p><h2>${esc(p.title)}</h2><span class="project-detail-years technical">${esc(p.years)}</span><p class="project-illustration-note">Изображение создано с помощью ИИ и иллюстрирует направление работ. Оно не является фотографией этого объекта.</p>${p.paragraphs.map(s=>`<p>${esc(s)}</p>`).join('')}</div></article>`).join('');
const replacements={SERVICES:services,FEATURED_PROJECTS:[13,26,24].map(id=>projectCard(data.projects.find(p=>p.id===id),true)).join(''),ALL_PROJECTS:data.projects.map(p=>projectCard(p)).join(''),PROJECT_COUNT:String(data.projects.length),KEY_OBJECTS:data.keyObjects.map(s=>`<li>${esc(s)}</li>`).join(''),CERTIFICATES:gallery(data.certificates,'certificates'),REVIEWS:gallery(data.reviews,'reviews'),PROJECT_DETAILS:details};
let template=fs.readFileSync(path.join(root,'src/app/landing.template.html'),'utf8');
for(const [key,value]of Object.entries(replacements))template=template.replaceAll('{{'+key+'}}',value);
if(/\{\{[A-Z_]+\}\}/.test(template))throw Error('Unresolved content placeholder');
fs.writeFileSync(path.join(root,'src/app/landing.generated.html'),template);
for(const [name,anchor]of Object.entries({news:'news',objects:'projects',services:'services',sertificate:'certificates',rews:'reviews',contacts:'contacts'}))fs.writeFileSync(path.join(root,'public',name+'.html'),`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/#${anchor}"><title>РелТех</title></head><body><a href="/#${anchor}">Перейти к обновлённому разделу</a></body></html>`);
console.log(`Content prepared: ${data.projects.length} projects, ${data.services.length} services, ${data.certificates.length} certificates, ${data.reviews.length} reviews.`);
