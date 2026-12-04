import { writeFileSync } from "fs";

const url = "https://celteron.github.io/poe2-campaign-route/route.json";
const target = new URL("../src/main/profiles/poe2/referenceData/levelingGuide.json", import.meta.url);

const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
const route = await response.json();
if (route?.schemaVersion !== 1 || !Array.isArray(route.pages) || !Array.isArray(route.acts)) {
	throw new Error(`${url}: not a schema version 1 route`);
}
writeFileSync(target, JSON.stringify(route, null, "\t") + "\n");
console.log(`levelingGuide.json: ${route.source.name} ${route.source.version}, ${route.pages.length} pages`);
