#!/usr/bin/env node
// Rebuilds data/onet_task_mix.json from the published O*NET database CSV files.
//   node scripts/fetch-onet.mjs          download, filter, write
//   node scripts/fetch-onet.mjs --check  download, compare with the committed file, write nothing
// Values are copied as published; nothing is estimated or filled in.
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = '31.0';
const BASE = `https://www.onetcenter.org/dl_files/database/db_${VERSION.replace('.', '_')}_csv/`;
const OUT = fileURLToPath(new URL('../data/onet_task_mix.json', import.meta.url));

const CODES = [
  '13-1082.00', '13-1131.00', '13-1161.00', '15-1232.00', '17-2112.00', '19-4031.00',
  '21-1021.00', '21-1094.00', '21-2021.00', '25-2031.00', '27-1024.00', '29-1141.00',
  '31-2021.00', '41-4012.00', '43-3031.00', '43-4051.00', '43-5071.00', '47-2111.00',
  '29-1071.00', '29-1292.00', '29-2043.00', '33-2011.00', '47-2152.00', '49-9041.00',
];

const FILES = {
  occupation_data: ['O*NET-SOC Code', 'Title'],
  work_context_categories: ['Element ID', 'Element Name', 'Scale ID', 'Category', 'Category Description'],
  work_context: ['O*NET-SOC Code', 'Element ID', 'Element Name', 'Scale ID', 'Category', 'Data Value', 'N', 'Recommend Suppress', 'Date', 'Domain Source'],
  work_activities: ['O*NET-SOC Code', 'Element ID', 'Element Name', 'Scale ID', 'Data Value', 'Recommend Suppress'],
};

const fail = (message) => { throw new Error(message); };

// RFC 4180: quoted fields may hold commas, doubled quotes and line breaks.
function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}
assert.deepEqual(parseCsv('a,"b, ""c""\nd"\r\n1,\n'), [['a', 'b, "c"\nd'], ['1', '']]);

function toRecords(name, text, columns) {
  const [header, ...rows] = parseCsv(text.replace(/^\uFEFF/, ''));
  for (const column of columns) if (!header?.includes(column)) fail(`${name}.csv: missing column "${column}"`);
  if (!rows.length) fail(`${name}.csv: no data rows`);
  return rows.map((row, i) => {
    if (row.length !== header.length) fail(`${name}.csv: row ${i + 2} has ${row.length} fields, expected ${header.length}`);
    return Object.fromEntries(header.map((column, j) => [column, row[j]]));
  });
}

function num(value, where) {
  const n = Number(value);
  if (value.trim() === '' || !Number.isFinite(n)) fail(`${where}: "${value}" is not a number`);
  return n;
}

// Blank is published for rows that are not from the worker survey (see Domain Source); only Y is a flag.
function suppressed(value, where) {
  if (!['Y', 'N', ''].includes(value)) fail(`${where}: unexpected Recommend Suppress "${value}"`);
  return value === 'Y';
}

const byId = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const sortedObject = (map) => Object.fromEntries([...map].sort(([a], [b]) => byId(a, b)));

async function download(dir) {
  const data = {};
  for (const [name, columns] of Object.entries(FILES)) {
    const url = `${BASE}${name}.csv`;
    const response = await fetch(url);
    if (!response.ok) fail(`${url}: HTTP ${response.status}`);
    const path = join(dir, `${name}.csv`);
    await writeFile(path, Buffer.from(await response.arrayBuffer()));
    data[name] = toRecords(name, await readFile(path, 'utf8'), columns);
  }
  return data;
}

function build({ occupation_data, work_context_categories, work_context, work_activities }) {
  const wanted = new Set(CODES);

  // Element -> its share scale and category labels in category order.
  const elements = new Map();
  for (const r of work_context_categories) {
    const id = r['Element ID'];
    if (!elements.has(id)) elements.set(id, { name: r['Element Name'], shareScale: r['Scale ID'], categories: [] });
    const element = elements.get(id);
    if (element.shareScale !== r['Scale ID']) fail(`${id}: more than one share scale`);
    const category = num(r['Category'], `${id} category`);
    if (category !== element.categories.length + 1) fail(`${id}: categories are not listed 1..n in order`);
    element.categories.push(r['Category Description']);
  }

  const titles = new Map(occupation_data.map((r) => [r['O*NET-SOC Code'], r['Title']]));

  const sources = new Map(CODES.map((code) => [code, new Set()]));
  const context = new Map(CODES.map((code) => [code, new Map()]));
  for (const r of work_context) {
    const code = r['O*NET-SOC Code'];
    if (!wanted.has(code)) continue;
    const id = r['Element ID'];
    const where = `${code} ${id}`;
    const element = elements.get(id) ?? fail(`${where}: element has no category labels`);
    const perCode = context.get(code);
    if (!perCode.has(id)) perCode.set(id, { shares: [], suppress: false });
    const entry = perCode.get(id);
    if (suppressed(r['Recommend Suppress'], where)) entry.suppress = true;
    sources.get(code).add(r['Domain Source']);
    const scale = r['Scale ID'];
    if (scale === element.shareScale) {
      const category = num(r['Category'], `${where} category`);
      if (entry.shares[category - 1] !== undefined) fail(`${where}: duplicate category ${category}`);
      entry.shares[category - 1] = num(r['Data Value'], `${where} share`);
    } else if (scale === element.shareScale.slice(0, -1)) { // CX for CXP, CT for CTP
      if (entry.mean !== undefined) fail(`${where}: duplicate mean row`);
      entry.mean = num(r['Data Value'], `${where} mean`);
      entry.n = num(r['N'], `${where} N`);
      entry.date = r['Date'];
    } else fail(`${where}: unexpected scale "${scale}"`);
  }

  const activities = new Map(CODES.map((code) => [code, new Map()]));
  for (const r of work_activities) {
    const code = r['O*NET-SOC Code'];
    if (!wanted.has(code)) continue;
    const id = r['Element ID'];
    const key = { IM: 'importance', LV: 'level' }[r['Scale ID']] ?? fail(`${code} ${id}: unexpected scale "${r['Scale ID']}"`);
    const perCode = activities.get(code);
    if (!perCode.has(id)) perCode.set(id, { elementId: id, name: r['Element Name'], suppress: false });
    if (suppressed(r['Recommend Suppress'], `${code} ${id}`)) perCode.get(id).suppress = true;
    if (perCode.get(id)[key] !== undefined) fail(`${code} ${id}: duplicate ${key} row`);
    perCode.get(id)[key] = num(r['Data Value'], `${code} ${id} ${key}`);
  }

  const occupations = {};
  for (const code of CODES) {
    const title = titles.get(code) ?? fail(`${code}: not in occupation_data.csv`);
    if (!context.get(code).size) fail(`${code}: no Work Context rows`);
    if (!activities.get(code).size) fail(`${code}: no Work Activities rows`);

    const workContext = new Map();
    for (const [id, e] of context.get(code)) {
      const expected = elements.get(id).categories.length;
      const complete = e.shares.length === expected && !e.shares.includes(undefined);
      if (e.mean === undefined || !complete) fail(`${code} ${id}: incomplete rows (mean or a category share is missing)`);
      workContext.set(id, { mean: e.mean, shares: e.shares, n: e.n, date: e.date, suppress: e.suppress });
    }

    const workActivities = [...activities.get(code).values()]
      .map((a) => {
        if (a.importance === undefined || a.level === undefined) fail(`${code} ${a.elementId}: importance or level is missing`);
        return { elementId: a.elementId, name: a.name, importance: a.importance, level: a.level, suppress: a.suppress };
      })
      .sort((a, b) => b.importance - a.importance || byId(a.elementId, b.elementId));

    // "Incumbent" means surveyed workers; "Occupational Expert" means the figures are shares of experts, not workers.
    const [domainSource, ...mixed] = sources.get(code);
    if (!domainSource || mixed.length) fail(`${code}: expected one Work Context Domain Source, got "${[...sources.get(code)].join('", "')}"`);

    occupations[code] = { title, domainSource, workContext: sortedObject(workContext), workActivities };
  }

  return {
    schemaVersion: 1,
    source: {
      name: `O*NET ${VERSION} Database`,
      databaseVersion: VERSION,
      url: 'https://www.onetcenter.org/database.html',
      files: Object.keys(FILES).map((name) => `${BASE}${name}.csv`),
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      licenseTermsUrl: 'https://www.onetcenter.org/license_db.html',
      retrievedAt: new Date().toISOString().slice(0, 10),
      attribution: `This page includes information from the O*NET ${VERSION} Database by the U.S. Department of Labor, Employment and Training Administration (USDOL/ETA). Used under the CC BY 4.0 license. O*NET® is a trademark of USDOL/ETA. Career Clarity has modified all or some of this information. USDOL/ETA has not approved, endorsed, or tested these modifications.`,
      modifications: `Filtered to ${CODES.length} occupations. Work Context mean and category-share rows are combined per element; Work Activities importance and level rows are combined per activity. Values are unchanged.`,
    },
    elements: sortedObject(new Map([...elements].map(([id, e]) => [id, { name: e.name, categories: e.categories }]))),
    occupations,
  };
}

const check = process.argv.includes('--check');
const dir = await mkdtemp(join(tmpdir(), 'onet-'));
try {
  const result = build(await download(dir));
  const existing = await readFile(OUT, 'utf8').catch(() => null);
  // Keep the committed retrieval date while the data is unchanged, so reruns produce no diff.
  if (existing) {
    const committed = JSON.parse(existing).source?.retrievedAt;
    const same = JSON.stringify({ ...result, source: { ...result.source, retrievedAt: committed } }, null, 2) + '\n';
    if (same === existing) result.source.retrievedAt = committed;
  }
  const json = JSON.stringify(result, null, 2) + '\n';
  if (check) {
    if (json !== existing) fail(`${OUT} differs from a fresh O*NET ${VERSION} extract (or is missing)`);
    console.log(`OK: ${OUT} matches a fresh O*NET ${VERSION} extract`);
  } else {
    await writeFile(OUT, json);
    console.log(`Wrote ${OUT}: ${CODES.length} occupations, ${Object.keys(result.elements).length} Work Context elements, O*NET ${VERSION}`);
  }
} catch (error) {
  console.error(`fetch-onet failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await rm(dir, { recursive: true, force: true });
}
