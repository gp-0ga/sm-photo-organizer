import test from "node:test";
import assert from "node:assert/strict";
import { genericPhotoBookEntries, photoBookSlot } from "../src/generic-photo-book.js";

test("汎用書式の調査区分と棟を写真帳用の写真へ引き継ぐ", () => {
  const assets = [{ assetNumber: "1", assetName: "校舎 / 3階 / 壁", fields: { 調査区分: "建築", "施設名・棟名": "校舎", 階数: "3階", 部位: "壁" } }];
  const file = { name: "001.jpg" };
  const result = genericPhotoBookEntries(assets, [{ file, assetNumber: "1", excluded: false }]);
  assert.deepEqual(result.map(({ section, building, floor, part, caption }) => ({ section, building, floor, part, caption })), [
    { section: "建築", building: "校舎", floor: "3階", part: "壁", caption: "校舎 / 3階 / 壁" },
  ]);
});

test("未分類写真があると写真帳を作らない", () => {
  assert.throws(() => genericPhotoBookEntries([], [{ file: { name: "001.jpg" }, assetNumber: null }]), /未分類/);
});

test("調査区分がない撮影対象は写真帳へ出力しない", () => {
  const assets = [{ assetNumber: "1", assetName: "校舎", fields: { "施設名・棟名": "校舎" } }];
  assert.throws(() => genericPhotoBookEntries(assets, [{ file: { name: "001.jpg" }, assetNumber: "1" }]), /調査区分/);
});

test("写真帳様式にない調査区分は事前に知らせる", () => {
  const assets = [{ assetNumber: "1", assetName: "校舎", fields: { 調査区分: "造園", "施設名・棟名": "校舎" } }];
  assert.throws(() => genericPhotoBookEntries(assets, [{ file: { name: "001.jpg" }, assetNumber: "1" }]), /対応する写真帳様式がありません/);
});

test("写真台帳の6枚ごとの説明欄を割り当てる", () => {
  assert.equal(photoBookSlot(0).captionCell, "D19");
  assert.equal(photoBookSlot(1).captionCell, "H19");
  assert.equal(photoBookSlot(5).captionCell, "H53");
  assert.equal(photoBookSlot(6).captionCell, "D75");
});
