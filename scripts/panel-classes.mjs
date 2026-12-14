import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const replacements = [
  ["overflow-x-auto rounded-2xl border border-[#10231f]/10 bg-white shadow-sm", "overflow-x-auto panel"],
  ["overflow-x-auto rounded-2xl bg-white shadow-sm", "overflow-x-auto panel"],
  ["rounded-2xl border border-[#10231f]/10 bg-white p-5 shadow-sm", "panel p-5"],
  ["rounded-2xl border border-[#10231f]/10 bg-white", "panel"],
  ["divide-y divide-[#10231f]/10 rounded-2xl bg-white px-5 shadow-sm", "panel divide-y divide-[#10231f]/10 px-5"],
  ["rounded-2xl bg-white px-5 py-6 text-sm text-[#0c5a47] shadow-sm", "panel px-5 py-6 text-sm text-[#0c5a47]"],
  ["rounded-2xl bg-white p-5 shadow-sm", "panel p-5"],
  ["rounded-2xl bg-white p-4 shadow-sm", "panel p-4"],
  ["rounded-2xl bg-white shadow-sm", "panel"],
];

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, files);
    else if (full.endsWith(".tsx")) files.push(full);
  }
  return files;
}

for (const file of walk("src")) {
  let text = readFileSync(file, "utf8");
  const next = replacements.reduce((value, [from, to]) => value.replaceAll(from, to), text);
  if (next !== text) {
    writeFileSync(file, next);
    console.log(file);
  }
}
