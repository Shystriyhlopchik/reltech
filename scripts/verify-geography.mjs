import assert from 'node:assert/strict';
import fs from 'node:fs';
import {geographyRegions, unlocatedProjects} from '../src/content/project-geography.js';
import {projectCoordinate, generateGeography} from './generate-geography.mjs';

const {projects} = JSON.parse(fs.readFileSync(new URL('../src/content/legacy-content.json', import.meta.url), 'utf8'));
const mapped = geographyRegions.flatMap(region => region.projects);
const all = [...mapped, ...unlocatedProjects];
assert.equal(new Set(all).size, all.length, 'An object must not be assigned to multiple regions');
assert.deepEqual([...all].sort((a, b) => a - b), projects.map(project => project.id).sort((a, b) => a - b), 'Every portfolio object must remain reachable');
for (const region of geographyRegions) {
  const [x, y] = projectCoordinate(region.coordinates);
  assert.ok(Number.isFinite(x) && Number.isFinite(y) && x > 0 && x < 1200 && y > 0 && y < 650, `Marker outside the map: ${region.id}`);
  if (region.pending) assert.equal(region.projects.length, 0, 'Pending regions must not invent projects');
}
assert.ok(projectCoordinate([88, 69])[1] < projectCoordinate([88, 56])[1], 'North must be above south');
assert.ok(projectCoordinate([20, 55])[0] < projectCoordinate([142, 51])[0], 'Kaliningrad must be west of Sakhalin');
const westOfAntimeridian = projectCoordinate([179.9, 66]);
const eastOfAntimeridian = projectCoordinate([-179.9, 66]);
assert.ok(Math.hypot(westOfAntimeridian[0] - eastOfAntimeridian[0], westOfAntimeridian[1] - eastOfAntimeridian[1]) < 3, 'Chukotka must not split at the antimeridian');
const html = generateGeography(projects);
assert.ok(!/NaN|Infinity|undefined/.test(html));
assert.equal((html.match(/data-geo-category=/g) || []).length, projects.length);
assert.equal((html.match(/data-geo-region=/g) || []).length, geographyRegions.length);
console.log(`PASS: all ${projects.length} objects reachable once, ${mapped.length} mapped objects, pending locations, finite projection, north-up orientation and antimeridian continuity.`);
