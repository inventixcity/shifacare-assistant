const base = process.argv[2] || "http://localhost:3000";
const accts = ["reception", "bilal", "usama", "rabia", "hira", "nadia", "kashif", "amna"];
let bad = 0;
for (const a of accts) {
  const email = `${a}@shifacare.example`;
  try {
    const r = await fetch(base + "/api/auth/login", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password: "Demo123!" }),
    });
    const j = await r.json().catch(() => ({}));
    const ok = r.status === 200 && j.redirect;
    if (!ok) bad++;
    console.log(`${ok ? "OK  " : "FAIL"} ${email.padEnd(30)} ${r.status} role=${j.user?.role} -> ${j.redirect}`);
  } catch (e) { bad++; console.log(`FAIL ${email} ${e.message}`); }
}
process.exit(bad ? 1 : 0);
