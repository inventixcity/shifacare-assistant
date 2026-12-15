import puppeteer from "puppeteer-core";
const base = process.argv[2] ?? "https://shifacare-assistant.vercel.app";
const out = process.argv[3];
const browser = await puppeteer.launch({ executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: "new", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"], defaultViewport: { width: 1440, height: 900 } });
async function login(page, email) {
  await page.goto(base + "/login", { waitUntil: "networkidle2" });
  await page.type('input[name="email"], input[type="email"]', email);
  await page.type('input[type="password"]', "Demo123!");
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle2" }), page.keyboard.press("Enter")]);
}
const ctx = await browser.createBrowserContext();
const r = await ctx.newPage();
await login(r, "reception@shifacare.example");
await r.screenshot({ path: `${out}/reception.png` });
await r.screenshot({ path: `${out}/reception-full.png`, fullPage: true });
const ctx2 = await browser.createBrowserContext();
const p = await ctx2.newPage();
await login(p, "usama@shifacare.example");
await p.screenshot({ path: `${out}/patient-empty.png` });
const box = await p.$("textarea, input[type=text]");
await box.type("parson busy hoon, Friday kar do");
await p.keyboard.press("Enter");
await new Promise((x) => setTimeout(x, 900));
await p.screenshot({ path: `${out}/patient-loading.png` });
await new Promise((x) => setTimeout(x, 6000));
await p.screenshot({ path: `${out}/patient-confirm.png` });
await browser.close();
console.log("done");
