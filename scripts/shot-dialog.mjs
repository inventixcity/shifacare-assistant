import puppeteer from "puppeteer-core";

// Opens the reception Reschedule panel and screenshots it: node scripts/shot-dialog.mjs <baseUrl> <out.png>
const [base, out] = [process.argv[2], process.argv[3]];
const b = await puppeteer.launch({
  executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  headless: "new",
  defaultViewport: { width: 1440, height: 900 },
});
const p = await b.newPage();
await p.goto(base + "/login", { waitUntil: "networkidle2" });
await p.type('input[type="email"], input[name="email"]', "reception@shifacare.example");
await p.type('input[type="password"]', "Demo123!");
await p.keyboard.press("Enter");
await p.waitForFunction(() => !location.pathname.startsWith("/login"), { timeout: 30000 });
await new Promise((x) => setTimeout(x, 3000));
for (const x of await p.$$("button")) {
  const t = await x.evaluate((e) => e.textContent?.trim());
  if (t === "Reschedule") {
    await x.click();
    break;
  }
}
await new Promise((x) => setTimeout(x, 15000));
await p.screenshot({ path: out });
await b.close();
console.log("ok");
