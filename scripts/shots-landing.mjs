import puppeteer from "puppeteer-core";
const [base, out] = [process.argv[2], process.argv[3]];
const b = await puppeteer.launch({ executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: "new", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"], defaultViewport: { width: 1440, height: 900 } });
const p = await b.newPage();
await p.goto(base + "/", { waitUntil: "networkidle2", timeout: 60000 });
await new Promise((r) => setTimeout(r, 2500));
const H = 9000;
let i = 0;
for (let y = 0; y < H && i < 9; y += 1100, i++) {
  if (i > 0) { await p.mouse.move(700, 450); for (let k = 0; k < 11; k++) { await p.mouse.wheel({ deltaY: 100 }); await new Promise((r) => setTimeout(r, 40)); } }
  await new Promise((r) => setTimeout(r, 1400));
  await p.screenshot({ path: `${out}/l${i}.png` });
}
await p.goto(base + "/login", { waitUntil: "networkidle2" });
await new Promise((r) => setTimeout(r, 1500));
await p.screenshot({ path: `${out}/login2.png` });
await b.close(); console.log("shots", i, "height", H);
