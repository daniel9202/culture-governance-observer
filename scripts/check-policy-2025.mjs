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
console.log("2025 年政策預算及核定分項核對通過");
