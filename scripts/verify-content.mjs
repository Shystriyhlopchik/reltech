import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=JSON.parse(fs.readFileSync(path.join(root,'src/content/legacy-content.json'),'utf8'));
const html=fs.readFileSync(path.join(root,'src/app/landing.generated.html'),'utf8');
const escape=s=>String(s).replace(/[&<>"'@]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','@':'&#64;'}[c]));
assert.equal(data.projects.length,26);
assert.equal(new Set(data.projects.map(p=>p.id)).size,26);
assert.equal(data.services.length,25);
assert.equal(data.certificates.length,13);
assert.equal(data.reviews.length,6);
assert.equal((html.match(/class="catalog-card"/g)||[]).length,26);
assert.equal((html.match(/data-project-details=/g)||[]).length,26);
assert.equal((html.match(/data-document-group="certificates"/g)||[]).length,13);
assert.equal((html.match(/data-document-group="reviews"/g)||[]).length,6);
for(const project of data.projects)for(const paragraph of project.paragraphs)assert.ok(html.includes(escape(paragraph)),`Missing original project paragraph: ${project.id}`);
for(const project of data.projects){
 assert.ok(typeof project.voltageClass==='string' && project.voltageClass.trim(),`Missing voltage class: ${project.id}`);
 const article=html.match(new RegExp(`<article data-project-details="${project.id}">[\\s\\S]*?</article>`))?.[0];
 assert.ok(article?.includes('Класс напряжения') && article.includes(escape(project.voltageClass)+' кВ'),`Missing voltage in project details: ${project.id}`);
}
for(const match of html.matchAll(/<button[^>]*data-project="(\d+)"[^>]*>[\s\S]*?<\/button>/g)){
 const project=data.projects.find(project=>String(project.id)===match[1]);
 assert.ok(match[0].includes('Класс напряжения') && match[0].includes(escape(project.voltageClass)+' кВ'),`Missing voltage in project card: ${match[1]}`);
}
for(const service of data.services)assert.ok(html.includes(escape(service)),`Missing service: ${service}`);
for(const item of data.keyObjects)assert.ok(html.includes(escape(item)),`Missing key object: ${item}`);
const assets=new Set([...html.matchAll(/(?:src|data-original)="(assets\/[^"?#]+)"/g)].map(m=>m[1]));
for(const asset of assets)assert.ok(fs.existsSync(path.join(root,'public',asset)),`Missing asset: ${asset}`);
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size,'Duplicate element IDs');
for(const match of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(match[1]),`Missing section: ${match[1]}`);
for(const file of ['news','objects','services','sertificate','rews','contacts'])assert.ok(fs.existsSync(path.join(root,'public',file+'.html')));
assert.ok(!/\{\{[A-Z_]+\}\}/.test(html),'Unresolved placeholders');
assert.ok(!/<script[\s>]/i.test(html),'Unexpected script in content');
assert.ok(html.includes('Работали в составе'),'Original team attribution missing');
console.log(`PASS: all 7 sections, 25 services, 26 complete project descriptions with voltage classes in every view, 13 documents, 6 reviews, ${assets.size} assets, legacy links and unique IDs.`);
