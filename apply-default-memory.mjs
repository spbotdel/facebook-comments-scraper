// Set the live default run memory (defaultRunOptions.memoryMbytes), owner decision 2026-11-30: 4096 -> 2048.
// Only defaultRunOptions is sent; its other fields (build, timeoutSecs) are preserved.
//
// Usage: APIFY_TOKEN=... node apply-default-memory.mjs            (dry run)
//        APIFY_TOKEN=... node apply-default-memory.mjs --apply    (submits the change)

const TOKEN = process.env.APIFY_TOKEN;
if (!TOKEN) throw new Error('APIFY_TOKEN is required.');

const ACTOR_ID = 'Ul5IlSzk7K0Lh8Qd6';
const MEMORY = 2048;
const APPLY = process.argv.includes('--apply');

const api = async (path, options = {}) => {
    const response = await fetch(`https://api.apify.com/v2/${path}`, {
        ...options,
        headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json', ...(options.headers || {}) },
    });
    const text = await response.text();
    if (!response.ok) throw new Error(`${options.method || 'GET'} ${path} failed: ${response.status} ${text}`);
    return JSON.parse(text);
};

const before = (await api(`acts/${ACTOR_ID}`)).data.defaultRunOptions;
const next = { ...before, memoryMbytes: MEMORY };
console.log('before:', JSON.stringify(before));
console.log('after: ', JSON.stringify(next));

if (!APPLY) {
    console.log('dry run, nothing sent. Pass --apply to submit.');
} else {
    await api(`acts/${ACTOR_ID}`, { method: 'PUT', body: JSON.stringify({ defaultRunOptions: next }) });
    const after = (await api(`acts/${ACTOR_ID}`)).data.defaultRunOptions;
    console.log('live:  ', JSON.stringify(after));
    if (after.memoryMbytes !== MEMORY) throw new Error('memoryMbytes did not change.');
}
