// Builds README.md, AI-LIST.md, docs/index.html and the cover pictures from data/settings.json.
//   node scripts/build.mjs           write the files
//   node scripts/build.mjs --check   fail if the data is wrong or a file is out of date
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const data = JSON.parse(read('data/settings.json'));
const all = data.services.flatMap((service) => service.settings);

// ---------- Check the data ----------

const problems = [];
const seen = new Set();
const starts = ['on', 'reported', 'varies', 'unstated'];

for (const service of data.services) {
  if (seen.has(service.id)) problems.push(`${service.id}: service listed twice`);
  seen.add(service.id);
  for (const item of service.settings) {
    const wrong = (text) => problems.push(`${item.id}: ${text}`);
    if (seen.has(item.id)) wrong('id used twice');
    seen.add(item.id);
    if (!item.link && !item.byHand && !item.path) wrong('needs a link, a path or byHand');
    for (const field of ['name', 'what', 'label', 'path', 'checked']) {
      if (!item[field]) wrong(`"${field}" is missing`);
    }
    if (!data.kinds[item.kind]) wrong(`unknown kind "${item.kind}"`);
    if (!starts.includes(item.starts)) wrong(`unknown starts "${item.starts}"`);
    if (!['company', 'news'].includes(item.basis)) wrong(`unknown basis "${item.basis}"`);
    if (item.starts !== 'unstated' && !item.startsSource) wrong('needs a startsSource');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.checked)) wrong('"checked" must be YYYY-MM-DD');
    if (!item.sources?.length) wrong('needs at least one source');
    if (item.startsSource && !item.sources.some((s) => s.url === item.startsSource.url)) {
      wrong('startsSource must also be in sources');
    }
    for (const url of [item.link, ...(item.sources ?? []).map((s) => s.url)]) {
      if (url && !/^https:\/\/[^\s|<>")]+$/.test(url)) wrong(`bad link ${url}`);
    }
  }
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

// ---------- README ----------

const link = (source) => `[${source.name}](${source.url})`;
const slug = (text) => text.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s/g, '-');
const longDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });

function startsText(item) {
  if (item.starts === 'on') return '**On**';
  if (item.starts === 'reported') return `**On**, says ${link(item.startsSource)}`;
  if (item.starts === 'varies') return 'It depends';
  return 'Company doesn’t say';
}

function whereText(item) {
  const path = item.path.includes(item.label) ? item.path : `${item.path}<br>Switch: *${item.label}*`;
  return item.link ? `[**Open it**](${item.link})<br>${path}` : path;
}

function row(item) {
  const mark = (item.basis === 'news' ? ' †' : '') + (item.seenInAccount ? ' ✓' : '');
  const who = item.who ? `<br>*For: ${item.who}.*` : '';
  // The "how it starts" column already links its own source.
  const sources = item.starts === 'reported' ? item.sources.filter((s) => s.url !== item.startsSource.url) : item.sources;
  const note = item.note ? `<br>*${item.note}*` : '';
  return `| **${item.name}**${mark}<br>${item.what}${who}${note} | ${startsText(item)} | ${whereText(item)} | ${sources.map(link).join('<br>')} |`;
}

const table = (items) =>
  ['| What to turn off | How it starts | Where the switch is | Source |', '|---|---|---|---|', ...items.map(row)].join('\n');

const sections = [];
for (const service of data.services) {
  const title = service.group ?? service.name;
  let section = sections.find((s) => s.title === title);
  if (!section) sections.push((section = { title, items: [], names: [] }));
  section.items.push(...service.settings);
  section.names.push(service.name);
}
const jump = data.services
  .map((service) => ({ name: service.name, to: slug(service.group ?? service.name) }))
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((s) => `[${s.name}](#${s.to})`)
  .join(' · ');

const first = all.filter((item) => item.startHere);
const count = (test) => all.filter(test).length;

const values = {
  TOTAL: all.length,
  SERVICES: data.services.length,
  FIRST_COUNT: first.length,
  FIRST: first
    .map((item, i) => `${i + 1}. ${item.link ? `[**${item.name}**](${item.link})` : `**${item.name}**`}<br>${item.path}`)
    .join('\n'),
  JUMP: jump,
  SECTIONS: sections.map((s) => `### ${s.title}\n\n${table(s.items)}\n\n<sub>[Back to the list of apps](#every-app)</sub>`).join('\n\n'),
  NO_SWITCH: data.noSwitch.map((n) => `- **${n.name}.** ${n.text} (${n.sources.map(link).join(', ')})`).join('\n'),
  ON: count((i) => i.starts === 'on'),
  REPORTED: count((i) => i.starts === 'reported'),
  VARIES: count((i) => i.starts === 'varies'),
  UNSTATED: count((i) => i.starts === 'unstated'),
  COMPANY: count((i) => i.basis === 'company'),
  NEWS: count((i) => i.basis === 'news'),
  UPDATED: longDate(data.updated),
  PROMPT: read('scripts/prompt.txt').trim(),
  BY_AI: count((i) => !i.byHand),
  SEEN: count((i) => i.seenInAccount),
};
const fill = (text) =>
  text.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`Unknown placeholder {{${key}}}`);
    return values[key];
  });

const readme =
  '<!-- Made by scripts/build.mjs. Edit data/settings.json or scripts/README.template.md, not this file. -->\n\n' +
  fill(read('scripts/README.template.md'));

// ---------- List for an AI ----------

const aiLine = (item) =>
  [
    `- **${item.name}**`,
    `  - Switch: "${item.label}"`,
    `  - Steps: ${item.path}`,
    item.link && `  - Link: ${item.link}`,
    `  - What it does: ${item.what}`,
    item.note && `  - Note: ${item.note}`,
    item.who && `  - For: ${item.who}`,
    item.byHand && `  - Why by hand: ${item.byHand}`,
  ].filter(Boolean).join('\n');
const aiPart = (test) =>
  data.services
    .map((service) => ({ name: service.name, items: service.settings.filter(test) }))
    .filter((service) => service.items.length)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((service) => `### ${service.name}\n\n${service.items.map(aiLine).join('\n')}`)
    .join('\n\n');
const aiList = `<!-- Made by scripts/build.mjs. Edit data/settings.json, not this file. -->

# Short list for an AI

This is the same list as the [README](README.md), written for an AI that works in your browser. The prompt to use with it is [in the README](README.md#let-an-ai-do-it-for-you).

Last checked on ${values.UPDATED}. Menus move, so a page may look different.

## Do these in the browser

${aiPart((item) => !item.byHand)}

## Do these by hand

${aiPart((item) => item.byHand)}
`;

// ---------- Score page ----------

const pageData = {
  updated: values.UPDATED,
  services: data.services.map(({ id, name, settings }) => ({
    id,
    name,
    settings: settings.map(({ id, kind, name, what, label, path, link, note, who }) => ({ id, kind, name, what, label, path, link, note, who })),
  })),
  kinds: data.kinds,
};
const page = read('scripts/page.template.html')
  .replace('/*DATA*/null', () => JSON.stringify(pageData).replace(/</g, '\\u003c'))
  .replaceAll('{{TOTAL}}', all.length)
  .replaceAll('{{SERVICES}}', data.services.length);

// ---------- Cover pictures ----------

function cover({ paper, card, ink, soft, line, on, off }) {
  const rows = ['google-gemini-training', 'chatgpt-training', 'linkedin-training', 'x-grok', 'google-ads'].map((id, i) => {
    const item = all.find((s) => s.id === id);
    const y = 118 + i * 52;
    const pill = (x, isOn) =>
      `<rect x="${x}" y="${y - 14}" width="48" height="28" rx="14" fill="${isOn ? on : off}"/><circle cx="${isOn ? x + 34 : x + 14}" cy="${y}" r="10" fill="#fff"/>`;
    return `${i ? `<path d="M48 ${y - 26}H752" stroke="${line}"/>` : ''}<text x="48" y="${y + 6}" font-size="19" fill="${ink}">${item.name}</text>${pill(544, true)}${pill(684, false)}`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 392" role="img" aria-label="Five example settings, on before and off after" font-family="-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif">
<rect width="800" height="392" rx="16" fill="${paper}"/><rect x="24" y="24" width="752" height="344" rx="12" fill="${card}" stroke="${line}"/>
<text x="568" y="68" font-size="17" font-weight="600" text-anchor="middle" fill="${soft}">Before</text><text x="708" y="68" font-size="17" font-weight="600" text-anchor="middle" fill="${soft}">After</text>
${rows.join('\n')}
</svg>
`;
}
const light = { paper: '#eef1f4', card: '#ffffff', ink: '#14202b', soft: '#51606e', line: '#dbe1e7', on: '#c8420b', off: '#8b98a5' };
const dark = { paper: '#0d1117', card: '#161d26', ink: '#e8edf2', soft: '#9aa8b5', line: '#2b3541', on: '#e8602c', off: '#5a6875' };

// ---------- Write or check ----------

const files = {
  'README.md': readme,
  'AI-LIST.md': aiList,
  'docs/index.html': page,
  'docs/cover-light.svg': cover(light),
  'docs/cover-dark.svg': cover(dark),
};
const checking = process.argv.includes('--check');
let stale = 0;
for (const [path, text] of Object.entries(files)) {
  const url = new URL(path, root);
  if (checking) {
    if (!existsSync(url) || readFileSync(url, 'utf8') !== text) {
      console.error(`${fileURLToPath(url)} is out of date. Run: node scripts/build.mjs`);
      stale += 1;
    }
  } else writeFileSync(url, text);
}
if (stale) process.exit(1);
console.log(`${checking ? 'Checked' : 'Built'} ${all.length} settings in ${data.services.length} services.`);
