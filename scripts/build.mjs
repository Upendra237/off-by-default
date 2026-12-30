// Builds README.md, the pages in list/, AI-LIST.md and docs/index.html from data/settings.json.
//   node scripts/build.mjs           write the files
//   node scripts/build.mjs --check   fail if the data is wrong or a file is out of date
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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

// One page for each kind of switch.
const pages = {
  ai: { file: 'ai-training.md', title: 'AI training', about: 'that stop apps from training AI on what you write, post and upload' },
  ads: { file: 'ads.md', title: 'Ads', about: 'for ads chosen using your data, and a few ads you can hide' },
  tracking: { file: 'tracking.md', title: 'Tracking', about: 'that limit what apps save and work out about you' },
  public: { file: 'seen-by-others.md', title: 'Seen by others', about: 'for who can see your payments, workouts and photos' },
};
const kinds = Object.keys(pages);
const services = [...data.services].sort((a, b) => a.name.localeCompare(b.name));
const ofKind = (service, kind) => service.settings.filter((item) => item.kind === kind);
const kindsOf = (service) => kinds.filter((kind) => ofKind(service, kind).length);
const spot = (service, kind) => `${pages[kind].file}#${slug(service.name)}`;

const first = all.filter((item) => item.startHere);
const count = (test) => all.filter(test).length;

const values = {
  TOTAL: all.length,
  SERVICES: data.services.length,
  FIRST_COUNT: first.length,
  KINDS: kinds
    .map((kind) => `- [**${pages[kind].title}**](list/${pages[kind].file}): ${count((i) => i.kind === kind)} switches ${pages[kind].about}.`)
    .join('\n'),
  APPS: services.map((service) => `[${service.name}](list/${spot(service, kindsOf(service)[0])})`).join(' · '),
  UNSTATED: count((i) => i.starts === 'unstated'),
  COMPANY: count((i) => i.basis === 'company'),
  NEWS: count((i) => i.basis === 'news'),
  UPDATED: longDate(data.updated),
  PROMPT: read('scripts/prompt.txt').trim(),
  AGAIN: count((i) => i.checked === '2026-12-30'),
  BY_AI: count((i) => !i.byHand),
  SEEN: count((i) => i.seenInAccount),
};
const fill = (text) =>
  text.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`Unknown placeholder {{${key}}}`);
    return values[key];
  });

const made = (from) => `<!-- Made by scripts/build.mjs. Edit ${from}, not this file. -->\n\n`;
const readme = made('data/settings.json or scripts/README.template.md') + fill(read('scripts/README.template.md'));
const howWeCheck = made('scripts/how-we-check.template.md') + fill(read('scripts/how-we-check.template.md'));

const startHere = `${made('data/settings.json')}# Start with these ${first.length}

[Back to the start](../README.md)

Only have ten minutes? Do these ten.

${first.map((item, i) => `${i + 1}. ${item.link ? `[**${item.name}**](${item.link})` : `**${item.name}**`}<br>${item.path}`).join('\n')}
`;

function kindPage(kind) {
  const { title, about } = pages[kind];
  const here = services.filter((service) => ofKind(service, kind).length);
  const sections = here.map((service) => {
    const others = kindsOf(service).filter((k) => k !== kind);
    const also = others.length ? `More for this app: ${others.map((k) => `[${pages[k].title}](${spot(service, k)})`).join(' · ')}\n\n` : '';
    return `## ${service.name}\n\n${also}${table(ofKind(service, kind))}`;
  });
  const none = data.noSwitch.map((n) => `- **${n.name}.** ${n.text} (${n.sources.map(link).join(', ')})`).join('\n');
  return `${made('data/settings.json')}# ${title}

[Back to the start](../README.md) · ${kinds.filter((k) => k !== kind).map((k) => `[${pages[k].title}](${pages[k].file})`).join(' · ')}

${count((i) => i.kind === kind)} switches ${about}. Press **Open it**, or follow the steps. [What the words and marks mean](how-we-check.md#how-to-read-the-tables).

${here.map((service) => `[${service.name}](#${slug(service.name)})`).join(' · ')}

${sections.join('\n\n')}
${kind === 'ai' ? `\n## No switch for these\n\n${none}\n` : ''}`;
}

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
  services
    .map((service) => ({ name: service.name, items: service.settings.filter(test) }))
    .filter((service) => service.items.length)
    .map((service) => `### ${service.name}\n\n${service.items.map(aiLine).join('\n')}`)
    .join('\n\n');
const aiList = `${made('data/settings.json')}# Short list for an AI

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

// ---------- Write or check ----------

const files = {
  'README.md': readme,
  'list/start-here.md': startHere,
  'list/how-we-check.md': howWeCheck,
  ...Object.fromEntries(kinds.map((kind) => [`list/${pages[kind].file}`, kindPage(kind)])),
  'AI-LIST.md': aiList,
  'docs/index.html': page,
};

// Every link inside the repo must land on a file and a heading that exist.
const headings = (text) => new Set([...text.matchAll(/^#{1,6} (.+)$/gm)].map((m) => slug(m[1])));
for (const [path, text] of Object.entries(files)) {
  if (!path.endsWith('.md')) continue;
  for (const [, to] of text.matchAll(/\]\((?!https:|\.\.\/\.\.\/issues)([^)]+)\)|src="([^"]+)"/g).map((m) => [0, m[1] ?? m[2]])) {
    const [name, anchor] = to.split('#');
    const target = name ? new URL(name, new URL(path, root)) : new URL(path, root);
    const key = decodeURIComponent(target.href.slice(root.href.length));
    if (!(key in files) && !existsSync(target)) problems.push(`${path}: broken link ${to}`);
    else if (anchor && !headings(files[key] ?? read(key)).has(anchor)) problems.push(`${path}: no heading for ${to}`);
  }
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const checking = process.argv.includes('--check');
let stale = 0;
for (const [path, text] of Object.entries(files)) {
  const url = new URL(path, root);
  if (checking) {
    if (!existsSync(url) || readFileSync(url, 'utf8') !== text) {
      console.error(`${fileURLToPath(url)} is out of date. Run: node scripts/build.mjs`);
      stale += 1;
    }
  } else {
    mkdirSync(new URL('./', url), { recursive: true });
    writeFileSync(url, text);
  }
}
if (stale) process.exit(1);
console.log(`${checking ? 'Checked' : 'Built'} ${all.length} settings in ${data.services.length} services.`);
