// Original, code-authored geometric graphics. No external paths or basemap data.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const write=(name,body)=>{
  const file=path.join(root,'public/assets',name);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,body+'\n');
};
const symbol='<rect x="1" y="1" width="62" height="62" rx="12" fill="#14283a"/><path d="M14 42V22h18v10H22m10 10h12V22h8" fill="none" stroke="#92c7ff" stroke-width="4" stroke-linecap="square"/><circle cx="14" cy="46" r="4" fill="#80d797"/><circle cx="52" cy="18" r="4" fill="#80d797"/>';
write('brand/identity-symbol.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${symbol}</svg>`);
write('brand/identity-wordmark.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 342 76" role="img" aria-label="НПП РелТех"><svg x="0" y="6" width="64" height="64" viewBox="0 0 64 64">${symbol}</svg><text x="80" y="21" font-family="Arial,sans-serif" font-size="12" font-weight="700" letter-spacing="4" fill="#47617a">НПП</text><text x="78" y="62" font-family="Arial,sans-serif" font-size="48" font-weight="700" letter-spacing="-2" fill="#14283a">РелТех</text></svg>`);
const paths={
  protection:'<path d="M16 5 26 9v9c0 6-10 11-10 11S6 24 6 18V9Z"/><path class="accent" d="m18 10-5 7h6l-5 6"/>',
  automation:'<rect x="8" y="8" width="16" height="16" rx="3"/><path d="M12 3v5m8-5v5m-8 16v5m8-5v5M3 12h5m-5 8h5m16-8h5m-5 8h5"/><path class="accent" d="M12 16h3l2-4 3 8"/>',
  documentation:'<path d="M8 4h11l6 6v18H8Z M19 4v7h6"/><path class="accent" d="M12 16h9m-9 5h9"/>',
  projects:'<path d="M5 27V12h9v15m0-20h13v20M3 27h26M19 12h3m-3 5h3m-3 5h3"/><path class="accent" d="M8 17h3m-3 5h3M17 3l-4 4h8"/>',
  installation:'<path d="M5 28V5h22v23M10 10h12m-12 6h12m-12 6h4m4 0h4"/><path class="accent" d="M11 3v4m10-4v4M11 26v4m10-4v4"/>',
  commissioning:'<circle cx="16" cy="16" r="11"/><path d="M8 17h4l3-7 4 12 3-5h3"/><path class="accent" d="m23 4 3 3M16 2v3"/>'
};
for(const [name,graphic] of Object.entries(paths)) write(`icons/${name}.svg`,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke="#14283a" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><style>.accent{stroke:#2d9245}</style>${graphic}</svg>`);
const cities=[
 ['Санкт-Петербург',95,175],['Москва и область',110,260],['Чебоксары',290,220],
 ['Тюмень',465,280],['Пыть-Ях',465,195],['Красноярск',645,300],['Норильск',645,130],
 ['Дальний Восток',845,245]
];
const routes=cities.map(([,x,y])=>`<path d="M290 220H${x}V${y}" fill="none" stroke="#b5cce2" stroke-width="2"/>`).join('');
const nodes=routes+cities.map(([name,x,y])=>`<circle cx="${x}" cy="${y}" r="7" fill="${name==='Чебоксары'?'#2d9245':'#2f73d1'}" stroke="white" stroke-width="3"/><text x="${x}" y="${y<220?y-18:y+30}" text-anchor="middle" font-size="16" font-weight="600" fill="#14283a">${name}</text>`).join('');
write('images/geography-diagram.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="470" viewBox="0 0 1000 470" role="img" aria-labelledby="title desc"><title id="title">География опыта команды РелТех</title><desc id="desc">Условная схема направлений, не географическая карта. От Санкт-Петербурга и Москвы через Чебоксары и Сибирь до Дальнего Востока.</desc><rect width="1000" height="470" rx="12" fill="#eef4fa"/><g font-family="Arial,sans-serif"><text x="40" y="50" fill="#14283a" font-size="28" font-weight="700">География опыта команды</text><text x="40" y="80" fill="#47617a" font-size="14">Условная схема направлений · без географического масштаба</text>${nodes}<path d="M40 370h920" stroke="#d2dfe9"/><text x="40" y="405" font-size="15" fill="#47617a">Дальний Восток: Хабаровск · Находка · Спасск-Дальний · Большой Камень</text><text x="40" y="437" font-size="14" fill="#47617a">База команды — Чебоксары. Объекты и состав работ представлены в портфолио.</text></g></svg>`);
console.log('Created 9 original vector assets.');
