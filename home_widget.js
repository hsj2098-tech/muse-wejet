// MUSE_HOME_WIDGET v1
// おうち・リモート操作ランチャー (Scriptable)
// ボタンのURLスキームは候補。開かないボタンは教えてもらって直す。
// シーンボタンはショートカット名「帰宅」「外出」を実行する。

const BUTTONS = [
  // アプリ起動ボタン [表示名, URL, 色]
  ["セサミ", "sesame://", "#5b8def"],
  ["SwitchBot", "switchbot://", "#e5534b"],
  ["Tapo", "tapo://", "#2ea8a0"],
  ["+Style", "plusstyle://", "#7a5fd0"],
  ["RemoteBoot", "remoteboot://", "#e08a2e"],
  ["WireGuard", "wireguard://", "#57606a"],
  ["リモート", "ms-rd://", "#3f7fbf"],
];
const SCENES = [
  ["帰宅", "shortcuts://run-shortcut?name=" + encodeURIComponent("帰宅"), "#2f9e44"],
  ["外出", "shortcuts://run-shortcut?name=" + encodeURIComponent("外出"), "#868e96"],
];

function makeButton(parent, label, url, width, height, colorHex) {
  const b = parent.addStack();
  b.layoutVertically();
  b.size = new Size(width, height);
  b.backgroundColor = new Color(colorHex);
  b.cornerRadius = 10;
  b.url = url;
  b.addSpacer();
  const row = b.addStack();
  row.layoutHorizontally();
  row.addSpacer();
  const tx = row.addText(label);
  tx.font = Font.semiboldSystemFont(12);
  tx.textColor = new Color("#ffffff");
  tx.lineLimit = 1;
  row.addSpacer();
  b.addSpacer();
  return b;
}

function buildWidget(family) {
  const w = new ListWidget();
  w.backgroundColor = new Color("#fdf3f7");
  w.setPadding(10, 10, 10, 10);

  const title = w.addText("おうち・リモート操作");
  title.font = Font.semiboldSystemFont(13);
  title.textColor = new Color("#6e6e73");
  w.addSpacer(8);

  if (family === "medium") {
    const srow = w.addStack();
    srow.layoutHorizontally();
    makeButton(srow, "🏠 帰宅", SCENES[0][1], 152, 38, SCENES[0][2]);
    srow.addSpacer(8);
    makeButton(srow, "🚶 外出", SCENES[1][1], 152, 38, SCENES[1][2]);
    w.addSpacer(8);
    const rows = [BUTTONS.slice(0, 4), BUTTONS.slice(4)];
    rows.forEach((items, ri) => {
      const row = w.addStack();
      row.layoutHorizontally();
      items.forEach((b, i) => {
        if (i > 0) row.addSpacer(6);
        makeButton(row, b[0], b[1], 74, 34, b[2]);
      });
      if (ri === 0) w.addSpacer(6);
    });
  } else {
    const picks = [SCENES[0], SCENES[1], BUTTONS[0], BUTTONS[1]];
    const rows = [picks.slice(0, 2), picks.slice(2)];
    rows.forEach((items, ri) => {
      const row = w.addStack();
      row.layoutHorizontally();
      items.forEach((b, i) => {
        if (i > 0) row.addSpacer(6);
        makeButton(row, b[0], b[1], 62, 34, b[2]);
      });
      if (ri === 0) w.addSpacer(6);
    });
  }
  return w;
}

const family = config.widgetFamily || "small";
const widget = buildWidget(family === "medium" ? "medium" : "small");
if (config.runsInWidget) {
  Script.setWidget(widget);
} else if (family === "medium") {
  await widget.presentMedium();
} else {
  await widget.presentSmall();
}
Script.complete();
