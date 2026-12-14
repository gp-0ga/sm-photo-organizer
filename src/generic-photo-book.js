export function genericPhotoBookEntries(assets, photos) {
  const byNumber = new Map(assets.map((asset) => [asset.assetNumber, asset]));
  const entries = [];
  for (const photo of photos) {
    if (photo.excluded) continue;
    if (!photo.assetNumber || photo.reviewRequired || photo.qrReadError) {
      throw new Error(`${photo.file.name}は未分類または要確認です。写真帳の作成前に確認してください。`);
    }
    const asset = byNumber.get(photo.assetNumber);
    if (!asset) throw new Error(`${photo.file.name}の撮影対象が一覧にありません。`);
    const fields = asset.fields ?? {};
    if (!fields["調査区分"] || !fields["施設名・棟名"]) {
      throw new Error(`${asset.assetNumber}の「調査区分」と「施設名・棟名」を撮影対象一覧に入力してください。`);
    }
    if (!/建築|電気|機械/.test(fields["調査区分"])) {
      throw new Error(`${asset.assetNumber}の調査区分「${fields["調査区分"]}」に対応する写真帳様式がありません。建築・電気設備・機械設備から選んでください。`);
    }
    entries.push({
      file: photo.file,
      assetNumber: asset.assetNumber,
      section: fields["調査区分"],
      building: fields["施設名・棟名"],
      floor: fields["階数"] || "",
      area: fields["エリア"] || "",
      room: fields["室名"] || "",
      part: fields["部位"] || "",
      caption: asset.assetName,
    });
  }
  return entries;
}

export function photoBookSlot(index) {
  if (!Number.isInteger(index) || index < 0) throw new Error("写真の配置番号が不正です。");
  const page = Math.floor(index / 6);
  const position = index % 6;
  const row = 19 + page * 56 + Math.floor(position / 2) * 17;
  return {
    captionCell: `${position % 2 === 0 ? "D" : "H"}${row}`,
    page,
  };
}
