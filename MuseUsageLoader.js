// MuseUsageLoader.js
// 取り込み用ローダー: Gist の raw URL から本体スクリプトを取得し、
// Scriptable のドキュメントフォルダへ書き込む。
// 目印文字列 "MUSE_USAGE_WIDGET" を含む .js はすべて上書きする。
// 本人を介するのは、このローダーのコピペ1回だけ。

const MAIN_URL = "https://raw.githubusercontent.com/hsj2098-tech/muse-wejet/main/muse_usage_widget.js";
const MARKER = "MUSE_USAGE_WIDGET";
const FALLBACK_NAME = "MuseUsage.js";

async function main() {
  const req = new Request(MAIN_URL);
  req.timeoutInterval = 15;
  const code = await req.loadString();
  if (!code || !code.includes(MARKER)) {
    throw new Error("本体スクリプトの取得に失敗しました");
  }
  const fm = FileManager.local();
  const dir = fm.documentsDirectory();
  const names = fm.listContents(dir).filter((n) => n.endsWith(".js") && !n.includes("Loader"));
  let updated = 0;
  for (const name of names) {
    const path = fm.joinPath(dir, name);
    try {
      const body = fm.readString(path);
      if (body && body.includes(MARKER)) {
        fm.writeString(path, code);
        updated++;
      }
    } catch (e) {}
  }
  if (updated === 0) {
    fm.writeString(fm.joinPath(dir, FALLBACK_NAME), code);
    updated = 1;
  }
  const w = new ListWidget();
  const t = w.addText(`取り込み完了 (${updated}件)`);
  t.font = Font.semiboldSystemFont(14);
  if (config.runsInWidget) {
    Script.setWidget(w);
  } else {
    await w.presentSmall();
  }
  Script.complete();
}

await main();
