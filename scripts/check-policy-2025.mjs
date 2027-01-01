import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const records = (name) => JSON.parse(readFileSync(new URL("../data/" + name + ".json", import.meta.url))).records;
const { topics } = records("topics_2025");
const { policy_budget, allocation } = records("policy_budget");
const sum = (rows, value) => rows.reduce((n, r) => n + value(r), 0);

// 機構專案若已在細項中獨列，不得再計入其他機構專案。
for (const t of topics) {
  const items = t.cards.flatMap(c => c.items);
  const a = allocation.find(r => r.topic === t.key && r.year === t.year);
  assert.equal(sum(items, i => i.list.amt) + t.unmatched.amt + sum(t.orgs, r => r[2]), t.total, t.title);
  assert.equal(sum(items, i => i.list.n) + t.unmatched.n + t.orgs.length, t.n, t.title);
  assert.equal(sum(a.recipients, r => r.amount), t.total, t.title);
  assert.equal(sum(a.recipients, r => r.n), t.n, t.title);
  const budget = policy_budget.filter(r => r.topic === t.key && r.year === t.year && r.group === "support");
  assert.equal(sum(budget, r => r.thousand), a.operating + a.capital + a.grants, t.title);
  for (const { list, name } of items) {
    assert.equal(sum(list.kinds, r => r[1]), list.n, name);
    assert.equal(sum(list.kinds, r => r[2]), list.amt, name);
  }
}
const kind = (id, category) => topics.flatMap(t => t.cards.flatMap(c => c.items))
  .find(i => i.id === id).list.kinds.find(r => r[0] === category).slice(1);
assert.deepEqual(kind("hist", "縣市政府"), [23, 31650000]);
assert.deepEqual(kind("vis", "縣市政府"), [3, 4400000]);
assert.deepEqual(kind("app", "公設財團法人與行政法人"), [4, 124624000]);
assert.equal(allocation.find(a => a.topic === "publishing" && a.year === 2025).next_year, 20760000);
// 文化資產：各年度分支計畫加總等於文資局單位預算的「文化資產業務」，2026 年起加上一般性補助款（千元）
const heritage = { 2016: 1161609, 2017: 2393779, 2018: 1252145, 2019: 1218818, 2020: 2240564, 2021: 1761208, 2022: 1939695, 2023: 2327175, 2024: 2242399, 2025: 3375272, 2026: 925468 + 1706277, 2027: 1051370 + 2361352 };
for (const [year, total] of Object.entries(heritage))
  assert.equal(sum(policy_budget.filter(r => r.topic === "heritage" && r.group === "support" && r.year === +year), r => r.thousand), total, `文化資產 ${year}`);
assert.equal(sum(policy_budget.filter(r => r.topic === "heritage" && r.group === "special"), r => r.thousand), 8819193);
// 名單是文資局自己的，和本部 8 個科目分開；個人只有合計，不能出現在受補助單位
const own = topics.find(t => t.key === "heritage");
assert.deepEqual([own.n, own.total], [546, 1542220265]);
assert.equal(own.cards.flatMap(c => c.items).flatMap(i => i.list.top).some(([name]) => /教授|助理|保存者/.test(name)), false);
console.log("2025 年政策預算及核定分項核對通過");
