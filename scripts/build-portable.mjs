import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {cp, mkdir, readFile, readdir, unlink, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {rollup} from 'rollup';
import {transform} from 'esbuild';
import {transformSync} from '@babel/core';
import {createEs2015LinkerPlugin} from '@angular/compiler-cli/linker/babel';
import {prerenderLanding} from './seo.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const projectRequire = createRequire(new URL('../package.json', import.meta.url));
const resolve = projectRequire.resolve;
const out = path.join(root, 'dist', 'reltech', 'browser');
const compiler = path.resolve(path.dirname(resolve('@angular/compiler-cli')), 'src/bin/ngc.js');
const rxjsRoot = path.dirname(resolve('rxjs/package.json'));
const entryFile = path.join(root, 'dist', 'out-tsc', 'main.js');
const linker = createEs2015LinkerPlugin({
  linkerJitMode: false,
  sourceMapping: false,
  logger: {level: 2, ...console},
  fileSystem: {
    resolve: path.resolve,
    dirname: path.dirname,
    relative: path.relative,
    exists: existsSync,
    readFile: file => readFileSync(file, 'utf8')
  }
});

execFileSync(process.execPath, ['scripts/generate-content.mjs'], {cwd: root, stdio: 'inherit'});
execFileSync(process.execPath, ['scripts/verify-media.mjs'], {cwd: root, stdio: 'inherit'});
execFileSync(process.execPath, [compiler, '-p', 'tsconfig.app.json'], {cwd: root, stdio: 'inherit'});

function resolveBrowserModule(specifier, importer) {
  if (path.isAbsolute(specifier)) return specifier;
  if (specifier.startsWith('.')) {
    const candidate = path.resolve(path.dirname(importer), specifier);
    return /\.(?:mjs|js)$/.test(candidate) ? candidate : `${candidate}.js`;
  }
  if (specifier === 'rxjs') return path.join(rxjsRoot, 'dist/esm/index.js');
  if (specifier === 'rxjs/operators') return path.join(rxjsRoot, 'dist/esm/operators/index.js');
  if (specifier === 'tslib') return path.join(path.dirname(resolve('tslib/package.json')), 'tslib.es6.mjs');
  return resolve(specifier);
}

const bundle = await rollup({
  input: entryFile,
  context: 'globalThis',
  plugins: [{
    name: 'reltech-browser-resolution',
    resolveId: resolveBrowserModule,
    transform(code, id) {
      const needsLinker = /[\\/]@angular[\\/](?:common|platform-browser)[\\/]/.test(id) && code.includes('ɵɵngDeclare');
      const linked = needsLinker
        ? transformSync(code, {filename: id, configFile: false, babelrc: false, plugins: [linker]}).code
        : code;
      return linked.replaceAll('typeof ngDevMode === \'undefined\' || ngDevMode', 'false')
        .replaceAll('typeof ngJitMode === \'undefined\' || ngJitMode', 'false');
    },
    async renderChunk(code) {
      return transform(code, {
        loader: 'js',
        minify: true,
        target: 'es2022',
        define: {ngDevMode: 'false', ngJitMode: 'false', ngI18nClosureMode: 'false'}
      });
    }
  }]
});
const result = await bundle.generate({format: 'es', entryFileNames: 'main-[hash].js'});
await bundle.close();

await mkdir(out, {recursive: true});
await cp(path.join(root, 'public'), out, {recursive: true});
// Repeated portable builds must not retain graphics removed from public.
async function removeStaleAssets(directory) {
  for (const item of await readdir(directory, {withFileTypes: true})) {
    const target = path.join(directory, item.name);
    if (item.isDirectory()) await removeStaleAssets(target);
    else {
      const relative = path.relative(out, target);
      if (!existsSync(path.join(root, 'public', relative))) await unlink(target);
    }
  }
}
await removeStaleAssets(path.join(out, 'assets'));
for (const item of result.output) {
  await writeFile(path.join(out, item.fileName), item.type === 'chunk' ? item.code : item.source);
}
const css = await Promise.all(['styles.css', 'brand.css', 'geography.css']
  .map(name => readFile(path.join(root, 'src', name), 'utf8')));
const minified = await transform(css.join('\n').replaceAll('../public/assets/', 'assets/'), {loader: 'css', minify: true});
await writeFile(path.join(out, 'styles.css'), minified.code);
const licensePaths = [
  ['@angular/core', 'LICENSE'],
  ['rxjs', 'LICENSE.txt'],
  ['tslib', 'CopyrightNotice.txt'],
  ['tslib', 'LICENSE.txt']
];
const licenses = await Promise.all(licensePaths.map(async ([name, file]) => {
  const directory = path.dirname(resolve(`${name}/package.json`));
  return `${name}\n${await readFile(path.join(directory, file), 'utf8')}`;
}));
await writeFile(path.join(out, '3rdpartylicenses.txt'), licenses.join('\n\n'));
const entry = result.output.find(item => item.type === 'chunk' && item.isEntry);
const page = await readFile(path.join(root, 'src', 'index.html'), 'utf8');
await writeFile(path.join(out, 'index.html'), page
  .replace('</head>', '  <link rel="stylesheet" href="styles.css">\n</head>')
  .replace('</body>', `<script type="module" src="${entry.fileName}"></script></body>`));
prerenderLanding(out);
for (const name of await readdir(out)) {
  if (name !== entry.fileName && /^main-[a-zA-Z0-9_-]+\.js$/.test(name)) {
    await unlink(path.join(out, name));
  }
}
console.log(`Angular AOT browser build: ${out}`);
