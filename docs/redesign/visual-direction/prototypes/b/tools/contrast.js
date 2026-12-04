// WCAG 2.x contrast ratios for prototype B's key token pairs. Run: node tools/contrast.js
// Keep these values in sync with assets/styles.css (:root / [data-theme=dark]).
const T = {
  light: {
    canvas: "#E9EDF2", panel: "#FFFFFF", sunken: "#F3F5F8", raised: "#FFFFFF",
    line: "#E1E5EB", control: "#7E8898", ink: "#0E1621", ink2: "#3B4656", muted: "#596577", faint: "#7A8494",
    accent: "#006B85", onAccent: "#FFFFFF", accentSoft: "#E1F1F5", accentText: "#005A70",
    danger: "#B3261E", dangerSoft: "#FCEBE9", warn: "#8A4F00", warnSoft: "#FBF0DC", ok: "#1B7347", okSoft: "#E3F3EA",
    gLogin: "#6347B8", gCard: "#2C57B0", gBank: "#17705F", gDoc: "#8E5A00", gNote: "#5F6470", gVehicle: "#A8471A", gContact: "#2A7A36", gBill: "#AE3156",
  },
  dark: {
    canvas: "#090D12", panel: "#11171F", sunken: "#0C1117", raised: "#18202A",
    line: "#222B36", control: "#617084", ink: "#E5EAF0", ink2: "#B9C2CE", muted: "#8E99A8", faint: "#6A7584",
    accent: "#4CC4DE", onAccent: "#04212A", accentSoft: "#0F2A33", accentText: "#6FD3EA",
    danger: "#FF8A80", dangerSoft: "#2E1517", warn: "#E9B44C", warnSoft: "#2B2113", ok: "#5CCF97", okSoft: "#11281D",
    gLogin: "#A895F0", gCard: "#86A9F2", gBank: "#5FCDB6", gDoc: "#E0B062", gNote: "#A9B0BC", gVehicle: "#F2A071", gContact: "#79CF86", gBill: "#F28BAA",
  },
};

function lum(hex) {
  const c = hex.replace("#", "").match(/../g).map((h) => parseInt(h, 16) / 255);
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const pairs = [
  ["ink", "panel", 4.5], ["ink", "canvas", 4.5], ["ink", "sunken", 4.5], ["ink2", "panel", 4.5], ["muted", "panel", 4.5],
  ["muted", "sunken", 4.5], ["muted", "canvas", 4.5], ["faint", "sunken", 3], ["faint", "panel", 3],
  ["accent", "panel", 4.5], ["accentText", "accentSoft", 4.5], ["onAccent", "accent", 4.5], ["accent", "canvas", 3],
  ["control", "panel", 3], ["control", "sunken", 3],
  ["danger", "panel", 4.5], ["danger", "dangerSoft", 4.5], ["warn", "panel", 4.5], ["warn", "warnSoft", 4.5], ["ok", "panel", 4.5], ["ok", "okSoft", 4.5],
  ["gLogin", "panel", 3], ["gCard", "panel", 3], ["gBank", "panel", 3], ["gDoc", "panel", 3], ["gNote", "panel", 3], ["gVehicle", "panel", 3], ["gContact", "panel", 3], ["gBill", "panel", 3],
];

let fail = 0;
for (const theme of Object.keys(T)) {
  console.log(`\n${theme}`);
  for (const [fg, bg, min] of pairs) {
    const r = ratio(T[theme][fg], T[theme][bg]);
    const ok = r >= min;
    if (!ok) fail++;
    console.log(`${ok ? "pass" : "FAIL"}  ${fg.padEnd(10)} ${T[theme][fg]} on ${bg.padEnd(10)} ${T[theme][bg]}  ${r.toFixed(2)}:1  (min ${min})`);
  }
}
console.log(fail ? `\n${fail} failing pair(s)` : "\nAll pairs pass");
process.exitCode = fail ? 1 : 0;
