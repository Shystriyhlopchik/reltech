import path from 'node:path';
import {root, prerenderLanding} from './seo.mjs';
prerenderLanding(path.join(root,'dist/reltech/browser'));
console.log('Static landing HTML prepared for indexing without JavaScript.');
