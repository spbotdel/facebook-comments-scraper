// Apply approved Store display fields to the comments Actor. Dry-run by default: prints before/after, no write.
// Usage: APIFY_TOKEN=... node apply-store-listing.mjs [--apply]
// Only the fields in `display` are sent. Visibility, pricing and monetization are never touched.
//
// 2026-11-28: title "Facebook Post Comments Scraper" -> "Facebook Comments Scraper - Replies & Reactions"
// (owner decision, docs/reports/store-visibility-2026-11-28.md item 3.1). description, seoTitle,
// seoDescription and categories stay as they are live.
const TOKEN = process.env.APIFY_TOKEN;
if (!TOKEN) throw new Error('APIFY_TOKEN is required.');
const APPLY = process.argv.includes('--apply');
const ACTOR_ID = 'Ul5IlSzk7K0Lh8Qd6';

const display = {
  title: 'Facebook Comments Scraper - Replies & Reactions',
};

if (display.title.length > 50) throw new Error('title exceeds 50 chars');

const pick = (a) => ({
  title: a.title,
  description: a.description,
  seoTitle: a.seoTitle,
  seoDescription: a.seoDescription,
  categories: a.categories,
  isPublic: a.isPublic,
});

const api = (path, init = {}) =>
  fetch(`https://api.apify.com/v2/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
  });

const readActor = async () => {
  const response = await api(`acts/${ACTOR_ID}`);
  const body = await response.json();
  if (!response.ok) throw new Error(`GET failed: ${response.status}`);
  return body.data;
};

const before = await readActor();
console.log('before:', JSON.stringify(pick(before), null, 2));
console.log('proposed:', JSON.stringify(display, null, 2));
console.log(`title ${display.title.length}/50`);

if (!APPLY) {
  console.log('Dry run. Re-run with --apply to PUT.');
  process.exit(0);
}

const response = await api(`acts/${ACTOR_ID}`, { method: 'PUT', body: JSON.stringify(display) });
console.log('PUT', response.status);
if (!response.ok) throw new Error(`PUT failed: ${response.status}`);

const after = await readActor();
const actual = pick(after);
console.log('after:', JSON.stringify(actual, null, 2));
const mismatches = Object.entries(display).filter(([key, value]) => actual[key] !== value);
if (mismatches.length) throw new Error(`Store listing did not persist: ${JSON.stringify(mismatches)}`);
for (const key of ['description', 'seoTitle', 'seoDescription', 'isPublic']) {
  if (after[key] !== before[key]) throw new Error(`${key} changed unexpectedly`);
}
if (JSON.stringify(after.categories) !== JSON.stringify(before.categories)) throw new Error('categories changed unexpectedly');
