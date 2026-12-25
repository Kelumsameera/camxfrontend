// Read-only check of a running shop: node scripts/smoke.mjs https://staging.example.lk [https://api.example.lk]
// It opens pages and public addresses only. It never signs in, orders or changes anything.
const [site, api] = process.argv.slice(2).map((value) => value.replace(/\/+$/, ""));
if (!/^https?:\/\//.test(site || "")) { console.error("Give the address of the shop."); process.exit(2); }
const headers = process.env.SMOKE_HEADERS ? JSON.parse(process.env.SMOKE_HEADERS) : {}; // For a host with access protection.
let failed = 0;
async function check(name, work) {
  try { const note = await work(); console.log(`ok    ${name}${note ? ` (${note})` : ""}`); }
  catch (error) { failed += 1; console.log(`FAIL  ${name}: ${error.message}`); }
}
const get = async (url, status = 200) => {
  const response = await fetch(url, { headers, redirect: "manual", signal: AbortSignal.timeout(20000) });
  if (response.status !== status) throw new Error(`answered ${response.status}, expected ${status}`);
  return response;
};
const need = (value, message) => { if (!value) throw new Error(message); };

await check("home page", async () => { const page = await (await get(site)).text(); need(/<h1/.test(page), "no heading"); need(!/localhost/.test(page.match(/rel="canonical" href="([^"]*)/)?.[1] || "") || site.includes("localhost"), "the canonical address is localhost: set NEXT_PUBLIC_SITE_URL"); });
await check("security headers", async () => { const { headers: sent } = await get(site); for (const name of ["content-security-policy", "strict-transport-security", "x-content-type-options"]) need(sent.has(name), `${name} is missing`); need(!/unsafe-eval/.test(sent.get("content-security-policy")), "this is a development build"); });
await check("products through the shop's own address", async () => { const { products, total } = await (await get(`${site}/api/products?paginated=true&limit=1`)).json(); need(Array.isArray(products), "no product list"); return `${total} products`; });
await check("settings", async () => { const settings = await (await get(`${site}/api/settings`)).json(); return settings.shipping ? "delivery charges are set" : "delivery charges are not set"; });
await check("sitemap", async () => need(/<urlset/.test(await (await get(`${site}/sitemap.xml`)).text()), "not a sitemap"));
await check("robots.txt", async () => { await get(`${site}/robots.txt`); });
await check("private addresses refuse strangers", async () => { for (const path of ["/api/orders", "/api/users/all", "/api/payments/refunds"]) await get(site + path, 401); });
if (api) await check("API is ready", async () => { await get(`${api}/health/ready`); });
console.log(failed ? `${failed} checks failed.` : "Every check passed.");
process.exitCode = failed ? 1 : 0;
