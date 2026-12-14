import test from "node:test";
import assert from "node:assert/strict";
import { genericAssets, parseGenericRows } from "../src/generic-list.js";

test("撮影対象一覧はNo.だけの行を読み飛ばし、空欄をフォルダ名に含めない", () => {
  const parsed = parseGenericRows([
    ["No.", "施設名・棟名", "階数", "エリア", "室名", "部位"],
    [1, "本館", "3階", "", "会議室", "壁"],
    [2, "", "", "", "", ""],
    [3, "本館", "", "", "会議室", "天井"],
  ], { preset: true });
  const assets = genericAssets(parsed);
  assert.equal(assets.length, 2);
  assert.equal(assets[0].folderName, "本館_3階_会議室_壁");
  assert.equal(assets[1].folderName, "本館_会議室_天井");
  assert.equal(assets[1].assetNumber, "3");
  assert.equal(assets[0].fields["施設名・棟名"], "本館");
  assert.equal(assets[0].fields["階数"], "3階");
});

test("部位をサブフォルダへ分けると親は部屋名までになる", () => {
  const parsed = parseGenericRows([["No.", "場所", "部位"], [1, "本館_会議室", "壁"]]);
  const assets = genericAssets(parsed, { subfolderColumn: 2 });
  assert.equal(assets[0].folderName, "本館_会議室");
  assert.equal(assets[0].genericSubfolder, "壁");
});
