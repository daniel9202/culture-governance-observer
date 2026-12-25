import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "..");
const configuredPython = process.env.PYTHON;
let python = configuredPython || (process.platform === "win32" ? "py" : "python3");
let usesWindowsLauncher = !configuredPython && process.platform === "win32";
if (usesWindowsLauncher) {
  const launcher = spawnSync("py", ["-3", "--version"], { stdio: "ignore" });
  if (launcher.error || launcher.status !== 0) {
    const programFiles = process.env.ProgramFiles || "C:\\Program Files";
    const installed = existsSync(programFiles)
      ? readdirSync(programFiles).filter(name => /^Python\d+$/.test(name)).sort().at(-1)
      : null;
    const installedPython = installed && resolve(programFiles, installed, "python.exe");
    const projectPython = resolve(root, ".tools", "python", "python.exe");
    if (installedPython && existsSync(resolve(programFiles, installed, "Lib", "encodings", "__init__.py"))) {
      python = installedPython;
      usesWindowsLauncher = false;
    } else if (existsSync(projectPython)) {
      python = projectPython;
      usesWindowsLauncher = false;
    }
  }
}
const pythonArgs = configuredPython || !usesWindowsLauncher
  ? ["scripts/build_data.py"]
  : ["-3", "scripts/build_data.py"];
const validation = spawnSync(python, pythonArgs, { cwd: root, stdio: "inherit" });
if (validation.error) throw validation.error;
if (validation.status !== 0) process.exit(validation.status ?? 1);

const dist = resolve(root, "dist");
rmSync(dist, { recursive: true, force: true });
mkdirSync(resolve(dist, "data"), { recursive: true });

const siteFiles = [
  "index.html", "styles.css", "app.js", "explore.js", "observatory.js", "policy.js", "nav.js", "cities.js", "mayors.html", "map.html", "map.js", "map-geometry.json", "district-geometry.json", "township-geometry.json",
  "councilors.html", "candidate-list.js", "public-candidates.js", "civic.html",
  "civic.js", "methodology.html", "updates.html", "about.html",
  "fulfillment.html", "fulfillment.js", "regions.html",
  "regions.js", "region.html", "region.js", "candidate.html", "candidate.js",
];
const dataFiles = [
  "central_finance.json", "policy_reports.json", "research.json", "observatory.json", "central_plan.json", "subsidy.json", "topics_2025.json", "policy_budget.json", "conference_issues.json",
  "candidates.json", "shared_policy_groups.json", "civic_policy_calls.json", "governments.json",
  "local_cultural_issues.json", "pledge_fulfillment.json", "region_metrics.json", "registered_candidates.json", "election_districts.json", "party_colors.json",
];

for (const file of siteFiles) cpSync(resolve(root, file), resolve(dist, file));
for (const file of dataFiles) cpSync(resolve(root, "data", file), resolve(dist, "data", file));
// 號次資料由資料端產生；還沒有檔案時前台只是不顯示號次，建置不該失敗。
if (existsSync(resolve(root, "data", "ballot_numbers.json"))) cpSync(resolve(root, "data", "ballot_numbers.json"), resolve(dist, "data", "ballot_numbers.json"));
cpSync(resolve(root, "data", "election_results.json"), resolve(dist, "data", "election_results.json"));

// 依檔案內容換掉 dist 裡的 ?v=，資料或程式一改，訪客就會拿到新檔；原始檔的版本號不用手動改。
const pages = readdirSync(dist).filter(file => /\.(js|html|css)$/.test(file));
const hash = file => createHash("sha256").update(readFileSync(resolve(dist, file))).digest("hex").slice(0, 10);
const link = /((?:data\/)?[\w-]+\.(?:js|css|json))\?v=[\w.-]+/g;
for (let round = 0, changed = true; changed; round++) {
  if (round > 20) throw new Error("版本號無法穩定，檔案可能互相引用");
  changed = false;
  for (const page of pages) {
    const path = resolve(dist, page), before = readFileSync(path, "utf8");
    const after = before.replace(link, (all, file) => existsSync(resolve(dist, file)) ? `${file}?v=${hash(file)}` : all);
    if (after !== before) { writeFileSync(path, after); changed = true; }
  }
}

console.log("site build passed");
