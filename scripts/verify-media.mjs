import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'src/content/media-provenance.json'),'utf8'));
const data=JSON.parse(fs.readFileSync(path.join(root,'src/content/legacy-content.json'),'utf8'));
const publicDir=path.join(root,'public');
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const allowed=new Map(manifest.assets.map(a=>[a.path,a]));
const legacyHashes=new Set(manifest.excludedLegacy.map(a=>a.sha256));
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
const verifyTree=dir=>{
 for(const file of walk(path.join(dir,'assets')).filter(f=>/\.(png|jpe?g|webp|svg|gif|ico|avif)$/i.test(f))){
  const relative=path.relative(dir,file).replaceAll('\\','/');
  assert.ok(allowed.has(relative),`Unregistered visual asset: ${relative}`);
  assert.ok(!legacyHashes.has(hash(file)),`Excluded legacy image content: ${relative}`);
 }
 for(const asset of manifest.assets){
  const file=path.join(dir,asset.path);
  assert.ok(fs.existsSync(file),`Missing visual asset: ${asset.path}`);
  assert.equal(hash(file),asset.sha256,`Changed visual asset: ${asset.path}`);
  if(asset.originalSha256)assert.equal(hash(file),asset.originalSha256,`Original document altered: ${asset.path}`);
 }
};
verifyTree(publicDir);
if(process.argv.includes('--dist'))verifyTree(path.join(root,'dist/reltech/browser'));
for(const file of ['src/app/landing.generated.html','src/index.html','src/app/landing-interactions.js']){
 const content=fs.readFileSync(path.join(root,file),'utf8');
 for(const match of content.matchAll(/assets\/[\w./-]+\.(?:svg|png|webp|jpe?g)/g))assert.ok(allowed.has(match[0]),`Unregistered reference in ${file}: ${match[0]}`);
}
assert.equal(manifest.assets.filter(a=>a.provenance==='company-owned-scan').length,19);
for(const project of data.projects){
 assert.equal(allowed.get(project.image)?.provenance,'generated-from-text');
 assert.equal(project.imageKind,'thematic-illustration');
}
const html=fs.readFileSync(path.join(root,'src/app/landing.generated.html'),'utf8');
assert.ok(!html.includes('фотография из портфолио'));
assert.equal((html.match(/class="project-illustration-note"/g)||[]).length,data.projects.length);
console.log(`PASS: ${manifest.assets.length} registered visual assets, 19 unchanged original scans, ${data.projects.length} labelled project illustrations, no excluded legacy graphics${process.argv.includes('--dist')?' in public or dist':''}.`);
