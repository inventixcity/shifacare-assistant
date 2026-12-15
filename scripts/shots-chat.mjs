import puppeteer from "puppeteer-core";
const [base, out] = [process.argv[2], process.argv[3]];
const b = await puppeteer.launch({ executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: "new", defaultViewport: { width: 1440, height: 900 } });
const r = await b.createBrowserContext(); const rp = await r.newPage();
async function login(page, email) {
  await page.goto(base + "/login", { waitUntil: "networkidle2" });
  await page.type('input[type="email"], input[name="email"]', email);
  await page.type('input[type="password"]', "Demo123!");
  await page.keyboard.press("Enter"); await page.waitForFunction(() => !location.pathname.startsWith("/login"), { timeout: 25000 }); await new Promise((x) => setTimeout(x, 2500));
}
await login(rp, "reception@shifacare.example");
await rp.evaluate(() => fetch("/api/admin/reset", { method: "POST" }));
const c = await b.createBrowserContext(); const p = await c.newPage();
await login(p, "bilal@shifacare.example");
await new Promise((x) => setTimeout(x, 2000));
await p.screenshot({ path: `${out}/c0.png` });
await p.click("form input"); await p.type("form input", "I'm busy the day after tomorrow, can we move my appointment to Friday, same time?");
await p.keyboard.press("Enter");
await new Promise((x) => setTimeout(x, 1300)); await p.screenshot({ path: `${out}/c1.png` });
await new Promise((x) => setTimeout(x, 5000)); await p.screenshot({ path: `${out}/c2.png` });
const btn = await p.$$("button"); for (const x of btn) { const t = await x.evaluate((e) => e.textContent); if (/^\s*Confirm/.test(t)) { await x.click(); break; } }
await new Promise((x) => setTimeout(x, 4500)); await p.screenshot({ path: `${out}/c3.png` });
await rp.goto(base + "/reception", { waitUntil: "networkidle2" }); await new Promise((x) => setTimeout(x, 3000));
await rp.screenshot({ path: `${out}/c4.png`, fullPage: true });
await b.close(); console.log("ok");
