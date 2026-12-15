import puppeteer from "puppeteer-core";
const [base, out] = [process.argv[2], process.argv[3]];
const b = await puppeteer.launch({ executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: "new", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"], defaultViewport: { width: 1440, height: 900 } });
const p = await b.newPage(); const errs = [];
p.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
await p.goto(base + "/login", { waitUntil: "networkidle2" }); await new Promise((r) => setTimeout(r, 7000));
await p.mouse.move(300, 400); await new Promise((r) => setTimeout(r, 800));
await p.screenshot({ path: out }); console.log("errors:", errs.slice(0, 4)); await b.close();
