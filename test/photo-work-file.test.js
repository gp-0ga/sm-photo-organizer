import test from "node:test";
import assert from "node:assert/strict";
import { defaultWorkName, projectNameFromSourceFile, workFileName } from "../src/photo-work-file.js";

test("資産リスト名からプロジェクト名を取り出す", () => {
  assert.equal(projectNameFromSourceFile("261016確定版_森_資産リスト.xlsx"), "森");
  assert.equal(projectNameFromSourceFile("森浄化センター_健全度判定表.xlsx"), "森浄化センター");
});

test("日付とプロジェクト名から作業名を作る", () => {
  assert.equal(defaultWorkName("261016確定版_森_資産リスト.xlsx", new Date(2026, 9, 30)), "2026-10-30_森");
});

test("作業名から安全な引き継ぎファイル名を作る", () => {
  assert.equal(workFileName("2026-10-30_森/浄化"), "2026-10-30_森_浄化_作業引継ぎ.json");
});
