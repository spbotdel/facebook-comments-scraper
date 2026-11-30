// Turn off isPPEPlatformUsagePaidByUser (decision 3.2, owner, 2026-11-30): we pay platform usage.
// Event prices are NOT touched; the new pricingInfos entry is a copy of the current one.
//
// Usage: APIFY_TOKEN=... node apply-platform-usage.mjs            (dry run, prints the diff)
//        APIFY_TOKEN=... node apply-platform-usage.mjs --apply    (submits the change)

const TOKEN = process.env.APIFY_TOKEN;
if (!TOKEN) throw new Error('APIFY_TOKEN is required.');

const ACTOR_ID = 'Ul5IlSzk7K0Lh8Qd6';
const APPLY = process.argv.includes('--apply');

const api = async (path, options = {}) => {
    const response = await fetch(`https://api.apify.com/v2/${path}`, {
        ...options,
        headers: { Authorization: `Bearer ${TOKEN}`, ...(options.headers || {}) },
    });
    const text = await response.text();
    if (!response.ok) throw new Error(`${options.method || 'GET'} ${path} failed: ${response.status} ${text}`);
    return JSON.parse(text);
};

const summary = (entry) => JSON.stringify({
    isPPEPlatformUsagePaidByUser: entry.isPPEPlatformUsagePaidByUser ?? false, // Apify omits the field when false
    minimalMaxTotalChargeUsd: entry.minimalMaxTotalChargeUsd,
    pricingPerEvent: entry.pricingPerEvent,
});

const history = (await api(`acts/${ACTOR_ID}`)).data.pricingInfos;
const current = history.at(-1);
const next = structuredClone(current);
delete next.createdAt;
delete next.startedAt;
delete next.apifyMarginPercentage;
next.isPPEPlatformUsagePaidByUser = false;

console.log('entries in history:', history.length);
console.log('before: isPPEPlatformUsagePaidByUser =', current.isPPEPlatformUsagePaidByUser);
console.log('after:  isPPEPlatformUsagePaidByUser =', next.isPPEPlatformUsagePaidByUser);
console.log('event prices unchanged:', JSON.stringify(current.pricingPerEvent) === JSON.stringify(next.pricingPerEvent));

if (!APPLY) {
    console.log('dry run: nothing submitted. Re-run with --apply to submit.');
    process.exit(0);
}

// Apify rejects dropping past entries (cannot-remove-pricing-info): send full history + new entry.
await api(`actors/${ACTOR_ID}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pricingInfos: [...history, next] }),
});

const live = (await api(`acts/${ACTOR_ID}`)).data.pricingInfos;
console.log('live entries:', live.length);
console.log('live last:', summary(live.at(-1)), 'startedAt', live.at(-1).startedAt);
