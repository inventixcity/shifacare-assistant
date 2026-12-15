import puppeteer from "puppeteer-core";
const [base, out] = [process.argv[2], process.argv[3]];
const b = await puppeteer.launch({ executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: "new", defaultViewport: { width: 1440, height: 900 } });
const p = await b.newPage();
await p.goto(base + "/login", { waitUntil: "networkidle2" });
await p.type('input[type="email"], input[name="email"]', "reception@shifacare.example");
await p.type('input[type="password"]', "Demo123!");
await p.keyboard.press("Enter"); await p.waitForFunction(() => !location.pathname.startsWith("/login"), { timeout: 25000 });
await new Promise((x) => setTimeout(x, 3500));
await p.screenshot({ path: `${out}/r0.png` });
for (const [i, h] of [[1, "#schedule"], [2, "#history"], [3, "#proof"]]) { await p.evaluate((h) => { location.hash = h; }, h); await new Promise((x) => setTimeout(x, 1500)); await p.screenshot({ path: `${out}/r${i}.png` }); }
await b.close(); console.log("ok");
