import { sanitizeFolderSegment } from "./domain.js";

export function parseGenericRows(rows, { preset = false } = {}) {
  const headers = (rows[0] ?? []).map((value) => String(value ?? "").trim());
  if (preset && !["No.", "施設名・棟名", "階数", "エリア", "室名", "部位"].every((header) => headers.includes(header))) {
    throw new Error("撮影対象一覧の見出しを確認してください。汎用書式なら項目名を自由に変更できます。");
  }
  const numberIndex = /^(no\.?|番号)$/i.test(headers[0] ?? "") ? 0 : -1;
  const columns = headers.map((name, index) => ({ name, index })).filter(({ name, index }) => name && index !== numberIndex);
  if (!columns.length) throw new Error("1行目に項目名を入力してください。");
  if (new Set(columns.map((column) => column.name)).size !== columns.length) throw new Error("同じ項目名が複数あります。見出しを区別してください。");
  const records = rows.slice(1).map((row, offset) => ({ row, rowNumber: offset + 2 }))
    .filter(({ row }) => columns.some(({ index }) => String(row[index] ?? "").trim()));
  if (!records.length) throw new Error("撮影対象が入力されていません。");
  return { columns, records, numberIndex };
}

export function genericAssets(parsed, { displayColumns, folderColumns, subfolderColumn = null } = {}) {
  const { columns, records, numberIndex } = parsed;
  const all = columns.map(({ index }) => index);
  const display = displayColumns?.length ? displayColumns : all;
  const folder = folderColumns?.length ? folderColumns : all;
  if (!folder.length) throw new Error("フォルダ名に使う項目を選択してください。");
  const seen = new Set();
  return records.map(({ row, rowNumber }, position) => {
    const number = numberIndex >= 0 ? String(row[numberIndex] ?? "").trim() : "";
    const assetNumber = number || String(position + 1);
    if (seen.has(assetNumber)) throw new Error(`No.「${assetNumber}」が重複しています。${rowNumber}行目を確認してください。`);
    seen.add(assetNumber);
    const selectedText = (indices) => indices.map((index) => String(row[index] ?? "").trim()).filter(Boolean);
    const values = selectedText(folder.filter((index) => index !== subfolderColumn));
    const part = subfolderColumn == null ? "" : String(row[subfolderColumn] ?? "").trim();
    const base = values.length ? values.map(sanitizeFolderSegment).join("_") : `対象_${assetNumber}`;
    const folderName = base;
    const assetName = selectedText(display).join(" / ") || `対象 ${assetNumber}`;
    const fields = Object.fromEntries(columns.map(({ name, index }) => [name, String(row[index] ?? "").trim()]));
    return { assetNumber, assetName, folderName, items: [], generic: true,
      genericBaseFolder: base, genericSubfolder: part ? sanitizeFolderSegment(part) : "", fields };
  });
}

export function showGenericConfig(container, parsed, onApply) {
  container.replaceChildren();
  container.hidden = false;
  const heading = document.createElement("strong");
  heading.textContent = `${parsed.records.length}件を確認しました。使う項目を選んでください。`;
  container.append(heading);
  const groups = {};
  for (const [key, label] of [["display", "マーカーに表示"], ["folder", "フォルダ名に使用"]]) {
    const fieldset = document.createElement("fieldset");
    const legend = document.createElement("legend");
    legend.textContent = label;
    fieldset.append(legend);
    groups[key] = [];
    for (const column of parsed.columns) {
      const row = document.createElement("label");
      const check = document.createElement("input");
      check.type = "checkbox";
      check.checked = true;
      check.value = String(column.index);
      groups[key].push(check);
      row.append(check, document.createTextNode(column.name));
      fieldset.append(row);
    }
    container.append(fieldset);
  }
  const subLabel = document.createElement("label");
  subLabel.textContent = "サブフォルダにする項目 ";
  const sub = document.createElement("select");
  sub.append(new Option("作らない（初期設定）", ""));
  for (const column of parsed.columns) sub.add(new Option(column.name, String(column.index)));
  subLabel.append(sub);
  container.append(subLabel);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "primary";
  button.textContent = "この内容で読み込む";
  button.addEventListener("click", () => {
    const selected = (key) => groups[key].filter((check) => check.checked).map((check) => Number(check.value));
    if (!selected("display").length || !selected("folder").length) {
      window.alert("表示とフォルダ名に使う項目をそれぞれ選んでください。");
      return;
    }
    try {
      onApply(genericAssets(parsed, { displayColumns: selected("display"), folderColumns: selected("folder"), subfolderColumn: sub.value === "" ? null : Number(sub.value) }));
    } catch (error) {
      window.alert(error.message ?? String(error));
    }
  });
  container.append(button);
}
