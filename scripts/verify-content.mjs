import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {projectVoltage} from './project-voltage.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=JSON.parse(fs.readFileSync(path.join(root,'src/content/legacy-content.json'),'utf8'));
const html=fs.readFileSync(path.join(root,'src/app/landing.generated.html'),'utf8');
const escape=s=>String(s).replace(/[&<>"'@]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','@':'&#64;'}[c]));
assert.equal(data.projects.length,46);
assert.equal(new Set(data.projects.map(p=>p.id)).size,data.projects.length);
assert.equal(data.services.length,25);
assert.equal(data.certificates.length,13);
assert.equal(data.reviews.length,6);
assert.equal((html.match(/class="catalog-card"/g)||[]).length,data.projects.length);
assert.equal((html.match(/data-project-details=/g)||[]).length,data.projects.length);
assert.ok(!/id="certificates"|href="#certificates"|data-document-group="certificates"/.test(html),'Removed certificate section is still referenced');
assert.equal((html.match(/data-document-group="reviews"/g)||[]).length,6);
for(const project of data.projects)for(const paragraph of project.paragraphs)assert.ok(html.includes(escape(paragraph)),`Missing original project paragraph: ${project.id}`);
for(const project of data.projects){
 assert.ok(typeof project.voltageClass==='string' && project.voltageClass.trim() || project.voltageStatus==='unconfirmed' && project.voltageNote,`Missing voltage class or explicit clarification: ${project.id}`);
 const article=html.match(new RegExp(`<article data-project-details="${project.id}">[\\s\\S]*?</article>`))?.[0];
 assert.ok(article?.includes('Класс напряжения') && article.includes(escape(projectVoltage(project))),`Missing voltage in project details: ${project.id}`);
 if(project.voltageStatus==='unconfirmed') assert.ok(article.includes(escape(project.voltageNote)),`Missing explanation of uncertain voltage: ${project.id}`);
}
for(const match of html.matchAll(/<button[^>]*data-project="(\d+)"[^>]*>[\s\S]*?<\/button>/g)){
 const project=data.projects.find(project=>String(project.id)===match[1]);
 assert.ok(match[0].includes('Класс напряжения') && match[0].includes(escape(projectVoltage(project))),`Missing voltage in project card: ${match[1]}`);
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
assert.deepEqual(data.projects.filter(p=>p.voltageStatus==='unconfirmed').map(p=>p.id),[36,40,41]);
assert.ok(html.includes('НПП РЕЛТЕХ / ЧЕБОКСАРЫ'));
assert.ok(html.includes(escape(data.contact.email)) && html.includes(escape(data.contact.phone)));
assert.ok(!/sale(?:@|&#64;)npp-reltech\.ru|79030649567|903\) 064/.test(html));
const policy=fs.readFileSync(path.join(root,'public/privacy.html'),'utf8');
assert.ok(policy.includes(escape(data.contact.email)) && policy.includes(escape(data.contact.legalName)));
console.log(`PASS: 25 services, ${data.projects.length} project descriptions with voltage or explicit clarification, 6 reviews, ${assets.size} assets, updated contacts, removed certificate section, legacy links and unique IDs.`);
