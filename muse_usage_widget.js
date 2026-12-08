// MUSE_USAGE_WIDGET v1
// Muse 週間使用率ウィジェット (Scriptable)
// データは Gist の usage.json (raw URL) から読む。読み取り専用。
// パラメータ (ウィジェット編集のパラメータ欄): 空欄=標準 / 2=ガラス風 / 3=ダーク

const DATA_URL = "https://raw.githubusercontent.com/hsj2098-tech/muse-wejet/main/usage.json";
const AVATAR_URL = "https://raw.githubusercontent.com/hsj2098-tech/muse-wejet/main/avatar.json";
const AVATAR_CACHE = "muse_usage_avatar.jpg";
const CACHE_NAME = "muse_usage_cache.json";

async function loadData() {
  try {
    const req = new Request(DATA_URL);
    req.timeoutInterval = 10;
    const data = await req.loadJSON();
    try {
      const fm = FileManager.local();
      const path = fm.joinPath(fm.documentsDirectory(), CACHE_NAME);
      fm.writeString(path, JSON.stringify(data));
    } catch (e) {}
    return data;
  } catch (e) {
    try {
      const fm = FileManager.local();
      const path = fm.joinPath(fm.documentsDirectory(), CACHE_NAME);
      if (fm.fileExists(path)) return JSON.parse(fm.readString(path));
    } catch (e2) {}
    return null;
  }
}


async function loadAvatar() {
  const fm = FileManager.local();
  const cachePath = fm.joinPath(fm.documentsDirectory(), AVATAR_CACHE);
  try {
    const req = new Request(AVATAR_URL);
    req.timeoutInterval = 10;
    const j = await req.loadJSON();
    if (j && j.avatar_b64) {
      const img = Image.fromData(Data.fromBase64String(j.avatar_b64));
      if (img) {
        try { fm.writeImage(cachePath, img); } catch (e) {}
        return img;
      }
    }
  } catch (e) {}
  try {
    if (fm.fileExists(cachePath)) return fm.readImage(cachePath);
  } catch (e2) {}
  return null;
}

function drawBar(percent, width, height, fg, bg) {
  const ctx = new DrawContext();
  ctx.size = new Size(width, height);
  ctx.opaque = false;
  ctx.respectScreenScale = true;
  const bgPath = new Path();
  bgPath.addRoundedRect(new Rect(0, 0, width, height), height / 2, height / 2);
  ctx.addPath(bgPath);
  ctx.setFillColor(bg);
  ctx.fillPath();
  const w = Math.max(height, Math.round(width * Math.min(100, Math.max(0, percent)) / 100));
  const fgPath = new Path();
  fgPath.addRoundedRect(new Rect(0, 0, w, height), height / 2, height / 2);
  ctx.addPath(fgPath);
  ctx.setFillColor(fg);
  ctx.fillPath();
  return ctx.getImage();
}

function drawFace(size) {
  const ctx = new DrawContext();
  ctx.size = new Size(size, size);
  ctx.opaque = false;
  ctx.respectScreenScale = true;
  const p = new Path();
  p.addEllipse(new Rect(1, 1, size - 2, size - 2));
  ctx.addPath(p);
  ctx.setFillColor(new Color("#f7c8d8"));
  ctx.fillPath();
  ctx.setStrokeColor(new Color("#d16a92", 0.9));
  ctx.setLineWidth(2);
  ctx.strokePath();
  return ctx.getImage();
}


function drawChart(history, t, W, H) {
  W = W || 300; H = H || 84;
  const PAD = 6;
  const LABEL_H = 12;
  const now = Date.now();
  const HOUR = 60 * 60 * 1000;
  const from = now - 24 * HOUR;
  const all = (history || []).slice().sort((a, b) => a.ts - b.ts);
  const ctx = new DrawContext();
  ctx.size = new Size(W, H);
  ctx.opaque = false;
  ctx.respectScreenScale = true;
  const plotB = H - PAD - LABEL_H;
  // baseline
  ctx.setStrokeColor(t.barBg);
  ctx.setLineWidth(1);
  const base = new Path();
  base.move(new Point(PAD, plotB));
  base.addLine(new Point(W - PAD, plotB));
  ctx.addPath(base);
  ctx.strokePath();
  // 使用量 = 1時間ごとの使用率の増分(%ポイント)を24本の棒で表示
  const buckets = new Array(24).fill(0);
  for (let i = 0; i < all.length; i++) {
    const p = all[i];
    if (p.ts < from || p.ts > now + 5 * 60 * 1000) continue;
    const prev = i > 0 ? all[i - 1].used : p.used;
    const idx = Math.min(23, Math.floor((p.ts - from) / HOUR));
    buckets[idx] += Math.max(0, p.used - prev);
  }
  const maxAmt = Math.max(5, Math.max.apply(null, buckets));
  const plotW = W - 2 * PAD;
  const slot = plotW / 24;
  const bw = Math.max(2, slot - 3);
  ctx.setFillColor(t.barFg);
  buckets.forEach((amt, i) => {
    if (amt <= 0) return;
    const h = (plotB - PAD) * (amt / maxAmt);
    const r = new Rect(PAD + i * slot + (slot - bw) / 2, plotB - h, bw, h);
    const path = new Path();
    path.addRoundedRect(r, 1.5, 1.5);
    ctx.addPath(path);
    ctx.fillPath();
  });
  // 横軸: 4時間ごとの時刻ラベル (hh)
  ctx.setFont(Font.systemFont(8));
  ctx.setTextColor(t.sub);
  ctx.setTextAlignedCenter();
  for (let i = 0; i < 24; i += 4) {
    const d = new Date(from + i * HOUR);
    const hh = ("0" + d.getHours()).slice(-2);
    const cx = PAD + i * slot + slot / 2;
    ctx.drawTextInRect(hh, new Rect(cx - 10, H - LABEL_H, 20, LABEL_H));
  }
  return ctx.getImage();
}function theme(param) {
  if (param === "3") {
    return {
      bg: new Color("#17181c"),
      text: new Color("#f5f5f7"),
      sub: new Color("#a1a1a6"),
      barBg: new Color("#3a3a3f"),
      barFg: new Color("#ff7eb0"),
    };
  }
  if (param === "2") {
    return {
      bg: new Color("#ffffff", 0.55),
      text: new Color("#1c1c1e"),
      sub: new Color("#5a5a5e"),
      barBg: new Color("#000000", 0.12),
      barFg: new Color("#e7548f"),
    };
  }
  return {
    bg: new Color("#fdf3f7"),
    text: new Color("#1c1c1e"),
    sub: new Color("#6e6e73"),
    barBg: new Color("#f3d3e0"),
    barFg: new Color("#e7548f"),
  };
}

function buildWidget(data, family, param, avatarImg) {
  const t = theme(param);
  const w = new ListWidget();
  w.backgroundColor = t.bg;
  const remaining = data ? data.remaining_percent : null;
  const used = data ? data.used_percent : null;

  if (family === "medium") {
    w.setPadding(12, 12, 10, 12);
    const main = w.addStack();
    main.layoutHorizontally();
    const left = main.addStack();
    left.layoutVertically();
    left.size = new Size(142, 0);
    const lrow = left.addStack();
    lrow.layoutHorizontally();
    lrow.centerAlignContent();
    if (avatarImg) {
      const av = lrow.addImage(avatarImg);
      av.imageSize = new Size(30, 30);
      av.cornerRadius = 7;
    } else {
      const face = lrow.addImage(drawFace(30));
      face.imageSize = new Size(30, 30);
    }
    lrow.addSpacer(6);
    const label = lrow.addText("Muse");
    label.font = Font.semiboldSystemFont(12);
    label.textColor = t.sub;
    left.addSpacer(5);
    const big = left.addText(remaining != null ? `残り ${remaining}%` : "残り --%");
    big.font = Font.boldSystemFont(29);
    big.textColor = t.text;
    big.lineLimit = 1;
    left.addSpacer(7);
    const bar = left.addImage(drawBar(remaining != null ? remaining : 0, 140, 12, t.barFg, t.barBg));
    bar.imageSize = new Size(140, 12);
    left.addSpacer(7);
    const d1 = left.addText(data ? `使用済み ${used}%` : "取得失敗");
    d1.font = Font.systemFont(11);
    d1.textColor = t.sub;
    const d2 = left.addText(data ? `リセット ${data.reset_label}` : "");
    d2.font = Font.systemFont(11);
    d2.textColor = t.sub;
    const d3 = left.addText(data ? `更新 ${data.updated_label}` : "");
    d3.font = Font.systemFont(11);
    d3.textColor = t.sub;
    main.addSpacer(8);
    const right = main.addStack();
    right.layoutVertically();
    right.size = new Size(158, 0);
    const cap2 = right.addText("24時間の使用量");
    cap2.font = Font.semiboldSystemFont(11);
    cap2.textColor = t.sub;
    right.addSpacer(3);
    const chart = right.addImage(drawChart(data ? data.history : null, t, 158, 104));
    chart.imageSize = new Size(158, 104);
  } else {
    w.setPadding(10, 10, 10, 10);
    const row = w.addStack();
    row.layoutHorizontally();
    row.centerAlignContent();
    if (avatarImg) {
      const av = row.addImage(avatarImg);
      av.imageSize = new Size(34, 34);
      av.cornerRadius = 8;
    } else {
      const face = row.addImage(drawFace(30));
      face.imageSize = new Size(30, 30);
    }
    row.addSpacer(6);
    const label = row.addText("Muse");
    label.font = Font.semiboldSystemFont(12);
    label.textColor = t.sub;
    w.addSpacer(6);
    const big = w.addText(remaining != null ? `${remaining}%` : "--%");
    big.font = Font.boldSystemFont(40);
    big.textColor = t.text;
    const cap = w.addText("残り（週間）");
    cap.font = Font.systemFont(11);
    cap.textColor = t.sub;
    w.addSpacer(6);
    const bar = w.addImage(drawBar(remaining != null ? remaining : 0, 130, 12, t.barFg, t.barBg));
    bar.imageSize = new Size(130, 12);
    w.addSpacer(6);
    const reset = w.addText(data ? `リセット ${data.reset_label}` : "取得失敗");
    reset.font = Font.systemFont(10);
    reset.textColor = t.sub;
    reset.lineLimit = 1;
  }

  w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);
  return w;
}

const data = await loadData();
const family = config.widgetFamily || "small";
const param = (args.widgetParameter || "").trim();
const avatarImg = await loadAvatar();
const widget = buildWidget(data, family === "medium" ? "medium" : "small", param, avatarImg);

if (config.runsInWidget) {
  Script.setWidget(widget);
} else if (family === "medium") {
  await widget.presentMedium();
} else {
  await widget.presentSmall();
}
Script.complete();
