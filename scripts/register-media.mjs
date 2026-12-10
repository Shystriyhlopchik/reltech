// Deliberately explicit: run only when the set of approved assets changes.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const publicDir=path.join(root,'public');
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const inventory=JSON.parse(fs.readFileSync(path.join(root,'private/legacy-assets/inventory.json'),'utf8').replace(/^\uFEFF/,''));
// Restore the previous company identity at the user's explicit request.
// This records the instruction to use it, without claiming verified ownership.
const restoredBrand=new Set(['assets/brand/site-logo-trim.png','assets/brand/site-symbol.png']);
const restoredHero='assets/images/hero-substation.webp';
const restoredLegacy=new Set([...restoredBrand,restoredHero]);
const suppliedStudioLogo='assets/brand/arman-studio-horizontal-reverse.svg';
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
const assets=walk(path.join(publicDir,'assets')).filter(f=>/\.(png|jpe?g|webp|svg|gif|ico|avif)$/i.test(f)).map(file=>{
 const name=path.relative(publicDir,file).replaceAll('\\','/');
 const original=inventory.find(i=>i.path===name);
 const document=name.startsWith('assets/documents/');
 const preview=document&&name.includes('-thumb.');
 const digest=hash(file);
 if(restoredLegacy.has(name)&&original?.sha256!==digest)throw Error(`Restored legacy asset changed: ${name}`);
 if(document&&!preview&&original?.sha256!==digest)throw Error(`Original scan changed: ${name}`);
 return {path:name,bytes:fs.statSync(file).size,sha256:digest,
   provenance:name===suppliedStudioLogo?'user-supplied-brand-asset':restoredBrand.has(name)?'legacy-brand-restored-by-user':name===restoredHero?'legacy-image-restored-by-user':document?(preview?'preview-of-company-scan':'company-owned-scan'):name.endsWith('.svg')?'original-code-authored-vector':'generated-from-text',
   rightsStatus:name===suppliedStudioLogo?'provided-by-user-use-requested':restoredLegacy.has(name)?'use-requested-by-user-rights-not-verified':document?'ownership-confirmed-by-user':'newly-created-no-third-party-reference',
   ...(name===suppliedStudioLogo?{sourceArchive:'Arman_Studio_Logo_Kit.zip',sourceEntry:'Arman_Studio_Logo_Kit/01_SVG/arman-horizontal-reverse.svg'}:{}),
   ...(document&&!preview?{originalSha256:original.sha256}:{})};
});
const prompts=JSON.parse(fs.readFileSync(path.join(root,'source-artwork/prompts.json'),'utf8'));
const manifest={version:1,updated:'2026-12-10',basis:'User confirmed ownership of document scans only; other legacy graphics have no permission. Subsequently, user explicitly requested restoration of the previous company logo and the hero-substation image; logo, site symbol and hero image restored as exceptions without asserting verified rights. User supplied Arman_Studio_Logo_Kit.zip and requested its studio logo in the footer.',
 limitations:'Generation and geometric drawing do not constitute legal clearance or a trademark search. No guarantee of absence of third-party claims.',
 generation:{tool:prompts.tool,referenceImages:[],promptFile:'source-artwork/prompts.json',
   masters:walk(path.join(root,'source-artwork/generated')).map(file=>({path:path.relative(root,file).replaceAll('\\','/'),sha256:hash(file)}))},
 excludedLegacy:inventory.filter(i=>!i.path.startsWith('assets/documents/')&&!restoredLegacy.has(i.path)).map(i=>({...i,action:'excluded-from-publication',archive:'private/legacy-assets/'+i.path.replace('assets/','')})),
 assets};
fs.writeFileSync(path.join(root,'src/content/media-provenance.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(`Registered ${assets.length} approved visual assets; ${manifest.excludedLegacy.length} legacy assets excluded.`);
