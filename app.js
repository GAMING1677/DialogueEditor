import {
  markSamples,
  userCharacters,
  workspaceStore,
  newScene,
  duplicateScene,
  uniqueTitle,
  ensureTutorial,
} from "./workspace.js";
import { readCharacters, mergeCharacters } from "./characters.js";
import trash from "./trash.svg?raw";
const $ = (id) => document.getElementById(id);
import fileImport from "./file-import.svg?raw";
import fileExport from "./file-export.svg?raw";
import users from "./users.svg?raw";
import folder from "./folder.svg?raw";
const icons = {
  remove: trash,
  import: fileImport,
  export: fileExport,
  users,
  folder,
};
const files = $("files");
document.addEventListener("click", (e) => {
  if (!files.contains(e.target) || e.target.closest(".file-list button"))
    files.open = false;
});
document.addEventListener("focusin", (e) => {
  if (!files.contains(e.target)) files.open = false;
});
files.onkeydown = (e) => {
  if (e.key === "Escape") {
    files.open = false;
    files.querySelector("summary").focus();
  }
};
const paths = {
  undo: "M9 5 3 11l6 6M3 11h12q6 0 6 8",
  redo: "M15 5l6 6-6 6M21 11H9q-6 0-6 8",
  copy: "M8 8h13v13H8zM4 16H3V3h13v1",
  duplicate: "M8 8h13v13H8zM4 16H3V3h13v1M11 14h7m-3.5-3.5v7",
  cut: "M9 8 21 20M9 16 21 4M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  paste: "M8 5H4v16h16V5h-4M8 3h8v5H8zM9 13h6m-6 4h6",

  anchor:
    "M12 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5ZM12 7v14M8 10h8M3 14q1 6 9 7 8-1 9-7M2 17l1-3 3 1m12 0 3-1 1 3",
  pencil: "M4 16 16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1 1-5ZM14 6l4 4",
  restart: "M4 4v6h6M4 10a8 8 0 1 1 1 7",
};
const icon = (k) =>
  icons[k] ??
  '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[k] +
    '"/></svg>';
document
  .querySelectorAll("[data-icon]")
  .forEach((b) => (b.innerHTML = icon(b.dataset.icon) + b.innerHTML));
function el(tag, txt = "", cls = "") {
  let e = document.createElement(tag);
  e.textContent = txt;
  e.className = cls;
  return e;
}
function btn(t, fn, c) {
  let b = el("button", t, c);
  b.onclick = fn;
  return b;
}
function portrait(girl, mood) {
  const hair = girl ? "#763e50" : "#293657",
    bg = girl ? "#ffd2c3" : "#c0defb";
  const eyes =
    mood === "smile"
      ? '<path d="M27 52q6-10 12 0M61 52q6-10 12 0" stroke="#442b3e" stroke-width="4" fill="none"/>'
      : '<g fill="#392539"><ellipse cx="33" cy="51" rx="5" ry="8"/><ellipse cx="67" cy="51" rx="5" ry="8"/></g><g fill="white"><circle cx="32" cy="48" r="2"/><circle cx="66" cy="48" r="2"/></g>';
  return new Blob(
    [
      `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 100 100"><rect width="100" height="100" fill="${bg}"/><path fill="${hair}" d="M6 90L9 38Q10 0 50 1Q93 0 92 45L96 90Z"/><path fill="${girl ? "#d25165" : "#40528e"}" d="M14 100Q20 75 50 75T86 100"/><path fill="white" d="M30 80L50 99L70 80"/><ellipse cx="50" cy="47" rx="34" ry="36" fill="#ffe1cc"/>${eyes}<path stroke="#ffab9f" stroke-width="5" d="M20 62h12m36 0h12"/><path fill="#bc535e" stroke="#8b4150" stroke-width="2" d="${mood === "panic" ? "M45 72Q50 56 55 72Z" : mood === "smile" ? "M42 65H58Q50 80 42 65Z" : "M45 68Q50 71 55 68"}"/><path fill="${hair}" d="M13 69Q-2 2 50 1Q95 3 86 68L72 32L77 42Q59 36 51 22L55 39L40 31L20 44Z"/><path fill="none" stroke="white" opacity=".24" stroke-width="5" d="M21 26Q30 15 40 15M59 13L73 20"/>${girl ? '<path fill="#ffce65" d="M82 11l4 8 9 2-7 6 1 9-8-5-9 4 3-9-7-7 10-1Z"/>' : ""}</svg>`,
    ],
    { type: "image/svg+xml" },
  );
}
const sample = () => ({
  id: crypto.randomUUID(),
  title: "はじめての会話",
  tutorial: true,
  actors: ["xiaohua", "player"].map((id, i) => ({
    id,
    name: ["シャオファ", "主人公"][i],
    sample: true,
    faces: ["normal", "smile", "panic"].map((f) => ({
      id: f,
      blob: portrait(!i, f),
    })),
  })),
  rows: [
    [
      "xiaohua",
      "smile",
      "セリフエディタへようこそ！\nこの吹き出しを押してみて。",
    ],
    [
      "player",
      "normal",
      "おっ、僕の番だ。\nこのセリフ、どこで書き換えられるの？",
    ],
    [
      "xiaohua",
      "normal",
      "上の会話シートだよ。\nついでに私の顔を押して、表情も変えてみて。",
    ],
    ["xiaohua", "panic", "……って、なんでこんなに慌ててるの、私！？"],
    ["player", "smile", "ごめん、ごめん。次は地の文を入れてみよう。"],
    ["", "", "二人は話者の一覧から「ナレーション（地の文）」を選んだ。"],
    ["player", "normal", "この続き、別の結末も試してみたいな。"],
    [
      "xiaohua",
      "smile",
      "じゃあ、上の「＋」で新しい会話を作ろう。\n私たちも連れていってね！",
    ],
    [
      "player",
      "smile",
      "できたら「ファイル」からJSON出力だね。\nよし、今度は君の物語を聞かせて！",
    ],
  ].map(([actor, face, text]) => ({ actor, face, text })),
  at: 0,
  frames: 4,
  fps: 60,
  width: 520,
  lines: 3,
});
let s,
  clip,
  dirty = false,
  timer,
  typing,
  undo = [],
  redo = [],
  urls = new Map();
const actor = (id) => s.actors.find((a) => a.id === id),
  face = (r) => actor(r.actor)?.faces.find((f) => f.id === r.face),
  current = () => s.rows[s.at];
function notify(t) {
  $("notice").textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => ($("notice").textContent = ""), 2600);
}
let scenes = [],
  storage,
  writing = false;
const histories = new WeakMap();
const changed = new Set();
function failed(error) {
  $("save").textContent = "保存失敗";
  dirty = true;
  notify(
    error?.name === "QuotaExceededError"
      ? "保存容量が足りません。会話をJSON出力してください"
      : error?.message || "保存できません。会話をJSON出力してください",
  );
}
function save() {
  changed.add(s.id);
  dirty = true;
  $("save").textContent = "保存中…";
  if (!writing) void flush();
}
async function flush() {
  writing = true;
  try {
    if (!storage)
      throw Error("ブラウザに保存できません。JSONを出力してください");
    while (changed.size) {
      const batch = new Set(changed);
      changed.clear();
      // Capture the edits before awaiting a digest or a database transaction.
      const state = scenes.map((doc) =>
        batch.has(doc.id)
          ? { ...doc, rows: doc.rows.map((row) => ({ ...row })) }
          : doc,
      );
      try {
        await storage.write(state, scenes.indexOf(s), batch);
      } catch (error) {
        for (const id of batch) changed.add(id);
        throw error;
      }
    }
    dirty = false;
    $("save").textContent = "✓　保存済み";
  } catch (error) {
    failed(error);
  } finally {
    writing = false;
  }
}
window.onbeforeunload = (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
};
const req = indexedDB.open("dialogue-editor-v1:" + location.pathname, 1);
req.onupgradeneeded = () => req.result.createObjectStore("data");
function startOffline() {
  storage = null;
  scenes = [sample()];
  activate(scenes[0]);
  failed();
}
req.onerror = startOffline;
req.onsuccess = async () => {
  storage = workspaceStore(req.result);
  let saved;
  try {
    saved = await storage.load();
  } catch {
    startOffline();
    return;
  }
  scenes = saved?.scenes ?? [];
  const template = sample();
  await markSamples(scenes, template.actors);
  const previous = scenes[saved?.active ?? 0];
  if (!saved?.introSeen) {
    // Add the guide once on upgrade. Closing it later is respected.
    const guide = ensureTutorial(scenes, template);
    activate(previous ?? guide);
    save();
  } else {
    activate(previous);
    $("save").textContent = "✓　保存済み";
  }
};
function activate(scene) {
  if (s) histories.get(s).scroll = $("sheet").scrollTop;
  s = scene;
  if (!histories.has(s)) histories.set(s, { undo: [], redo: [], scroll: 0 });
  ({ undo, redo } = histories.get(s));
  typing = null;
  drawTabs();
  s.fps ??= 60;
  s.frames ??= Math.max(1, Math.round(s.fps / (s.speed || 15)));
  delete s.speed;
  s.showFace ??= true;
  $("show-face").checked = s.showFace;
  $("show-face").onchange = () => {
    s.showFace = $("show-face").checked;
    showPortrait(current());
    fit();
    save();
  };
  s.selected ??= s.at;
  s.rewind ??= "scene";
  for (let k of ["frames", "fps", "width", "lines"]) {
    let input = $(k);
    input.value = s[k];
    input.oninput = () => {
      if (input.value && input.validity.valid) {
        s[k] = +input.value;
        preview();
        save();
      }
    };
    input.onchange = () => (input.value = s[k]);
  }
  render();
  $("sheet").scrollTop = histories.get(s).scroll;
}
function image(f) {
  if (!f) return el("span", "?", "empty");
  if (!urls.has(f.blob)) urls.set(f.blob, URL.createObjectURL(f.blob));
  let img = el("img");
  img.src = urls.get(f.blob);
  img.alt = f.id;
  return img;
}
// Snapshots share immutable image blobs
function snapshot() {
  return { ...s, rows: s.rows.map((r) => ({ ...r })) };
}
function record() {
  typing = null;
  undo.push(snapshot());
  if (undo.length > 120) undo.shift();
  redo.length = 0;
}
function restore(from, to) {
  if (!from.length) return;
  typing = null;
  to.push(snapshot());
  let { rows, actors, at, selected, rewind } = from.pop();
  Object.assign(s, { rows, actors, at, selected, rewind });
  render(true);
  save();
}
function change(fn, focus = true) {
  record();
  fn();
  s.selected = s.at;
  render(focus);
  save();
}
function insert(i, row) {
  change(() => {
    const prev = s.rows[i - 1];
    s.rows.splice(
      i,
      0,
      row
        ? { actor: row.actor, face: row.face, text: row.text }
        : {
            actor: prev?.actor ?? "",
            face: prev?.face ?? "",
            text: "",
          },
    );
    s.at = i;
  });
}
function remove(index = s.at) {
  if (s.rows[index])
    change(() => {
      s.rows.splice(index, 1);
      s.at = Math.max(0, Math.min(index, s.rows.length - 1));
    }, false);
}
function copy() {
  if (current()) {
    clip = { ...current() };
    buttons();
    notify("行をコピーしました");
  }
}
const actions = {
  undo: () => restore(undo, redo),
  redo: () => restore(redo, undo),
  cut: () => {
    copy();
    remove();
  },
  copy,
  paste: () => clip && insert(current() ? s.at + 1 : 0, clip),
  duplicate: () => current() && insert(s.at + 1, current()),
  remove: () => remove(),
};
Object.keys(actions).forEach((k, i) => {
  if ([2, 5].includes(i)) $("tools").append(el("hr"));
  const b = btn("", actions[k]);
  b.id = k;
  b.title = [
    "元に戻す (Ctrl+Z)",
    "やり直す (Ctrl+Y)",
    "行を切り取り",
    "行をコピー",
    "直下に貼り付け",
    "行を複製",
    "行を削除",
  ][i];
  b.setAttribute("aria-label", b.title);
  b.innerHTML = icon(k);
  $("tools").append(b);
});
function buttons() {
  for (let k in actions)
    $(k).disabled = !(
      { undo: undo.length, redo: redo.length, paste: clip }[k] ??
      (k === "paste" ? false : current())
    );
}
$("add").onclick = $("append").onclick = () => insert(s.rows.length);
function resize(t) {
  t.style.height = "1px";
  t.style.height = t.scrollHeight + 2 + "px";
}
function select(i, fromPreview = false) {
  if (!fromPreview && s.selected !== i) {
    s.selected = i;
    if (i === s.at) {
      updateRewind();
      save();
    }
  }
  if (i === s.at) return;
  typing = null;
  $("rows").children[s.at]?.classList.remove("active");
  s.at = i;
  $("rows").children[i].classList.add("active");
  preview();
  save();
}
$("show-preview").onclick = () => {
  $("preview").scrollIntoView({ block: "start" });
  $("back-to-row").focus({ preventScroll: true });
};
$("back-to-row").onclick = () => {
  const line = $("rows").children[s.at]?.querySelector("textarea") ?? $("add");
  line.focus({ preventScroll: true });
  line.scrollIntoView({ block: "center" });
};
function nextLine(i) {
  const next = $("rows").children[i + 1]?.querySelector("textarea");
  if (!next) {
    notify("最終行です。＋ 行を追加 または Ctrl + Enter で挿入できます");
    return;
  }
  next.focus();
  next.setSelectionRange(next.value.length, next.value.length);
  next.scrollIntoView({ block: "nearest" });
}
function render(focus = false) {
  const list = $("rows");
  list.replaceChildren();
  let warnings = [];
  s.rows.forEach((r, i) => {
    let row = el("div", "", "grid row" + (i === s.at ? " active" : "")),
      a = actor(r.actor),
      f = face(r);

    row.addEventListener("focusin", () => select(i));
    row.onmousedown = () => select(i);
    let who = el("select");
    who.ariaLabel = "話者 " + (i + 1);
    who.add(new Option("ナレーション（地の文）", ""));
    if (!a && r.actor) who.add(new Option(r.actor, r.actor));
    s.actors.forEach((c) => who.add(new Option(c.name, c.id)));
    who.value = r.actor;
    who.onchange = () =>
      change(() => {
        r.actor = who.value;
        r.face = actor(r.actor)?.faces[0]?.id || "";
      });
    let pick = btn("", () => choose(r), "face");
    if (!r.actor) {
      pick.disabled = true;
      pick.textContent = "—";
      pick.ariaLabel = "地の文は表情なし";
    } else pick.append(image(f), el("span", r.face || "選択"));
    if (r.actor && (!a || !f)) {
      (a ? pick : who).classList.add("bad");
      warnings.push(
        i + 1 + "行目　" + (!a ? "話者 " + r.actor : "表情 " + r.face),
      );
    }
    let t = el("textarea");
    t.rows = 1;
    t.enterKeyHint = "next";
    // Some virtual keyboards only send beforeinput for the return key.
    let shiftEnter = false;
    t.onkeydown = (e) => {
      shiftEnter = e.key === "Enter" && e.shiftKey;
    };
    t.onkeyup = t.onfocus = () => {
      shiftEnter = false;
    };
    t.onbeforeinput = (e) => {
      if (
        !shiftEnter &&
        !e.isComposing &&
        e.cancelable &&
        ["insertLineBreak", "insertParagraph"].includes(e.inputType)
      ) {
        e.preventDefault();
        nextLine(i);
      }
    };
    t.value = r.text;
    t.placeholder = "セリフを入力…";
    t.ariaLabel = "セリフ " + (i + 1);
    t.oninput = () => {
      if (typing !== t || Date.now() - t.last > 700) record();
      typing = t;
      t.last = Date.now();
      r.text = t.value;
      resize(t);
      preview();
      buttons();
      save();
    };
    t.onblur = () => (typing = null);
    let plus = btn("", () => insert(i), "insert");
    plus.append(el("b", "＋"));
    plus.tabIndex = -1;
    plus.title = "ここに挿入";
    plus.onmousedown = (e) => e.stopPropagation();
    const del = btn(
      "",
      () => {
        remove(i);
        notify(i + 1 + "行目を削除しました");
      },
      "delete-row",
    );
    del.innerHTML = icon("remove");
    del.title = del.ariaLabel = i + 1 + "行目を削除";
    const after = btn("＋ 挿入", () => insert(i + 1), "after");
    after.ariaLabel = i + 1 + "行目の下に挿入";
    const newline = btn(
      "改行",
      () => {
        t.focus();
        t.setRangeText("\n", t.selectionStart, t.selectionEnd, "end");
        t.dispatchEvent(new Event("input", { bubbles: true }));
      },
      "newline",
    );
    newline.onmousedown = (e) => e.preventDefault();
    const pin = btn("", () => toggleAnchor(i), "row-anchor");
    pin.innerHTML = icon("anchor");
    pin.append(el("span", "アンカー"));
    const controls = el("div", "", "line-actions");
    controls.append(pin, newline, after);
    row.append(
      el("span", String(i + 1), "num"),
      who,
      pick,
      t,
      controls,
      del,
      plus,
    );
    syncAnchor(row, i);
    list.append(row);
  });
  list.querySelectorAll("textarea").forEach(resize);
  $("warnings").textContent = warnings.length
    ? "⚠ 未登録 " + warnings.length + "件　" + warnings[0].slice(0, 42)
    : "";
  $("warnings").title = warnings.join("\n");
  $("count").textContent = s.rows.length + " 行";
  buttons();
  preview();
  releaseImages();
  if (focus) list.children[s.at]?.querySelector("textarea").focus();
}
window.onresize = () => {
  document.querySelectorAll("textarea").forEach(resize);
  if (s) {
    fit();
    revealTab();
  }
};
document.addEventListener("keydown", (e) => {
  if (!s || $("modal").open || e.isComposing || e.keyCode === 229) return;
  let k = e.key.toLowerCase(),
    ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && ["z", "y"].includes(k)) {
    e.preventDefault();
    actions[k === "y" || e.shiftKey ? "redo" : "undo"]();
    return;
  }
  if (!e.target.closest(".row")) return;
  if (k === "enter" && !e.shiftKey && e.target.matches("textarea")) {
    e.preventDefault();
    if (ctrl) insert(s.at + 1);
    else nextLine(s.at);
  }
  if (ctrl && e.shiftKey && ["c", "x", "v"].includes(k)) {
    e.preventDefault();
    actions[{ c: "copy", x: "cut", v: "paste" }[k]]();
  }
});
let full = [],
  progress = 0,
  raf,
  running = false;
const segmenter = new Intl.Segmenter("ja", { granularity: "grapheme" });
function fit() {
  let win = $("window");
  win.style.width = s.width + "px";
  const frame = $("frame");
  const total = s.width + ($("portrait").hidden ? 0 : 128);
  frame.style.zoom = Math.min(
    1,
    Math.max(0.06, (frame.parentNode.clientWidth - 2) / (total + 24)),
  );
}
function showPortrait(r) {
  const panel = $("portrait");
  panel.hidden = !s.showFace || !r?.actor;
  const f = !panel.hidden && face(r);
  if (panel.hidden) {
    panel.replaceChildren();
    return;
  }
  const src = f && urls.get(f.blob);
  if (
    src &&
    panel.firstElementChild?.src === src &&
    panel.lastElementChild?.textContent === f.id
  )
    return;
  panel.replaceChildren(image(f), el("span", f ? f.id : "未登録"));
  panel.title = r.face || "表情なし";
}
function preview() {
  cancelAnimationFrame(raf);
  running = false;
  progress = 0;
  const r = current(),
    text = r?.text || "";
  full = Array.from(segmenter.segment(text), (v) => v.segment);
  const hasNext = !!r && s.at + 1 < s.rows.length;
  $("window").disabled = !hasNext;
  $("advance").textContent = !hasNext && r ? "おわり" : "";
  $("window").ariaLabel = [
    actor(r?.actor)?.name || r?.actor,
    text,
    hasNext ? "次のセリフへ" : $("advance").textContent,
  ]
    .filter(Boolean)
    .join("　");
  showPortrait(r);
  $("speaker").hidden = !!r && !r.actor;
  $("speaker").textContent = actor(r?.actor)?.name || r?.actor || "";
  $("window").classList.toggle("narration", !!r && !r.actor);
  $("line").textContent = r ? s.at + 1 + " 行目" : "—";
  $("stats").textContent =
    full.length +
    " 文字　/　" +
    ((full.length * s.frames) / s.fps).toFixed(2) +
    " 秒";
  $("play").disabled = !full.length;
  updateRewind();
  $("play").textContent = "▶　再生";
  let m = $("message");
  m.style.height = s.lines * 26 + "px";
  m.textContent = text + "\u200b";
  fit();
  $("overflow").textContent =
    m.scrollHeight > m.clientHeight + 1 ? "⚠ 行数超過" : "";
  m.textContent = text;
}
function play() {
  if (running) {
    cancelAnimationFrame(raf);
    running = false;
    $("play").textContent = "▶　再開";
    return;
  }
  running = true;
  $("play").textContent = "Ⅱ　一時停止";
  let start = performance.now() - (progress * 1000 * s.frames) / s.fps;
  function tick(now) {
    progress = Math.max(0, ((now - start) * s.fps) / (1000 * s.frames));
    $("message").textContent = full.slice(0, Math.floor(progress)).join("");
    if (progress >= full.length) {
      running = false;
      progress = 0;
      $("play").textContent = "▶　再生";
    } else raf = requestAnimationFrame(tick);
  }
  tick(performance.now());
}
function anchorIndex() {
  return s.rows.findIndex((row) => row.anchor);
}
function updateRewind() {
  const anchor = anchorIndex();
  const here = anchor >= 0 && anchor === s.at;
  $("anchor").disabled = !current();
  $("anchor").setAttribute("aria-pressed", String(here));
  $("anchor-label").textContent = here
    ? "アンカー解除"
    : anchor < 0
      ? "アンカーを設定"
      : "アンカーを移動";
  $("anchor").title = here ? "このアンカーを解除" : "この行にアンカーを設定";
  $("anchor-option").disabled = anchor < 0;
  $("anchor-option").textContent =
    anchor < 0
      ? "アンカーから（未設定）"
      : "アンカーから（" + (anchor + 1) + "行目）";
  $("selected-option").textContent = current()
    ? "選択中のセリフから（" + (s.selected + 1) + "行目）"
    : "選択中のセリフから";
  if (s.rewind === "anchor" && anchor < 0) s.rewind = "scene";
  $("rewind").value = s.rewind;
  $("rewind").disabled = $("restart").disabled = !current();
}
function syncAnchor(row, index) {
  const active = !!s.rows[index].anchor;
  row.classList.toggle("anchored", active);
  const pin = row.querySelector(".row-anchor");
  pin.setAttribute("aria-pressed", String(active));
  pin.title = pin.ariaLabel =
    index + 1 + (active ? "行目のアンカーを解除" : "行目にアンカーを設定");
}
$("anchor").onclick = () => toggleAnchor(s.at);
function toggleAnchor(index) {
  if (!s.rows[index]) return;
  record();
  const previous = anchorIndex();
  if (previous >= 0) {
    delete s.rows[previous].anchor;
    syncAnchor($("rows").children[previous], previous);
  }
  if (previous !== index) {
    s.rows[index].anchor = true;
    syncAnchor($("rows").children[index], index);
    s.rewind = "anchor";
  }
  updateRewind();
  buttons();
  save();
}
$("rewind").onchange = (e) => {
  s.rewind = e.target.value;
  save();
};
function playFrom(index) {
  if (!s.rows[index]) return;
  if (s.at === index) preview();
  else select(index, true);
  // Keep the preview in place on mobile. Only scroll the desktop sheet.
  const sheet = $("sheet");
  if (
    sheet.scrollHeight > sheet.clientHeight &&
    getComputedStyle(sheet).overflowY === "auto"
  ) {
    const row = $("rows").children[s.at].getBoundingClientRect();
    const bounds = sheet.getBoundingClientRect();
    const top = bounds.top + sheet.querySelector(".head").offsetHeight;
    if (row.top < top || row.height > bounds.bottom - top)
      sheet.scrollTop += row.top - top;
    else if (row.bottom > bounds.bottom)
      sheet.scrollTop += row.bottom - bounds.bottom;
  }
  if (full.length) play();
}
$("window").onclick = () => playFrom(s.at + 1);
$("play").onclick = play;
$("restart").onclick = () => {
  const index =
    s.rewind === "selected"
      ? s.selected
      : s.rewind === "anchor"
        ? anchorIndex()
        : 0;
  playFrom(index);
};
const modal = $("modal");
$("shortcuts").onclick = () => {
  dialog("キーボードショートカット");
  const groups = [
    [
      "セリフの編集",
      [
        ["Enter", "次のセリフへ移動"],
        ["Shift+Enter", "セリフ内で改行"],
        ["Ctrl+Enter", "直下に新しい行を挿入"],
        ["Tab", "次の項目へ移動"],
        ["Shift+Tab", "前の項目へ移動"],
      ],
    ],
    [
      "行の操作",
      [
        ["Ctrl+Shift+C", "選択行をコピー"],
        ["Ctrl+Shift+X", "選択行を切り取り"],
        ["Ctrl+Shift+V", "選択行の直下に貼り付け"],
      ],
    ],
    [
      "その他",
      [
        ["Ctrl+Z", "元に戻す"],
        ["Ctrl+Y", "やり直す"],
        ["Ctrl+Shift+Z", "やり直す"],
        ["Esc", "メニューやダイアログを閉じる"],
      ],
    ],
  ];
  const guide = el("section", "", "shortcut-guide");
  for (const [name, items] of groups) {
    const list = el("dl");
    guide.append(el("h3", name), list);
    for (const [combo, description] of items) {
      const keys = el("dd");
      for (const key of combo.split("+")) {
        if (keys.childElementCount) keys.append(" + ");
        keys.append(el("kbd", key));
      }
      list.append(el("dt", description), keys);
    }
  }
  guide.append(
    el(
      "small",
      "Macでは Ctrl の代わりに ⌘ も使えます。行の操作は会話シート内で使えます。",
    ),
  );
  modal.append(guide);
};
function dialog(title) {
  modal.setAttribute("aria-label", title);
  const bar = el("nav");
  bar.append(
    el("strong", title),
    el("i"),
    btn("閉じる", () => modal.close()),
  );
  modal.replaceChildren(bar);
  if (!modal.open) modal.showModal();
}
function choose(r) {
  dialog("表情を選択　" + (actor(r.actor)?.name || r.actor));
  let grid = el("div", "", "tiles");
  modal.append(grid);
  for (let f of actor(r.actor)?.faces || []) {
    let b = btn(
      "",
      () => {
        modal.close();
        change(() => (r.face = f.id));
      },
      "tile" + (f.id === r.face ? " active" : ""),
    );
    b.append(image(f), el("span", f.id));
    grid.append(b);
  }
  if (!grid.children.length)
    grid.append(el("p", "この話者には表情が登録されていません"));
  modal.append(btn("キャラクター管理", () => manage(actor(r.actor), r.actor)));
}
$("manage").onclick = () => manage(actor(current()?.actor) || s.actors[0]);
async function verifyImage(blob) {
  const img = new Image();
  img.src = URL.createObjectURL(blob);
  try {
    await img.decode();
  } finally {
    URL.revokeObjectURL(img.src);
  }
}
function bulkControls() {
  const box = el("section", "", "bulk");
  const info = el(
    "p",
    "フォルダ名がキャラクターID、画像名が表情IDになります。",
  );
  const status = el("div", "", "bulk-status");
  status.setAttribute("role", "status");
  const bar = el("div", "", "flex");
  for (const zip of [false, true]) {
    const input = el("input");
    input.type = "file";
    if (zip) input.accept = ".zip";
    else {
      input.webkitdirectory = true;
      input.multiple = true;
    }
    input.hidden = true;
    const button = btn(zip ? "ZIPから" : "フォルダから", () => input.click());
    input.ariaLabel = button.textContent;
    input.onchange = async () => {
      const files = Array.from(input.files);
      input.value = "";
      if (!files.length) return;
      const panel = box.closest("dialog");
      const disabled = [
        ...panel.querySelectorAll(
          "button:not(:disabled),select:not(:disabled),input:not(:disabled)",
        ),
      ];
      for (const c of disabled) c.disabled = true;
      status.textContent = "画像を確認中…";
      let groups;
      try {
        groups = await readCharacters(files, zip, verifyImage);
      } catch (e) {
        status.textContent = "取り込み失敗　" + e.message;
        return;
      } finally {
        for (const c of disabled) c.disabled = false;
      }
      if (!box.isConnected || !panel.open) return;
      status.textContent = "";
      const review = el("dialog", "", "review");
      review.append(
        el("strong", "取り込み内容の確認"),
        el("p", "登録するとキャラクター管理の未保存の編集は破棄されます。"),
      );
      let conflicts = 0;
      for (const g of groups) {
        const existing = actor(g.id);
        const duplicates = g.faces.filter((f) =>
          existing?.faces.some((old) => old.id === f.id),
        );
        conflicts += duplicates.length;
        review.append(
          el(
            "p",
            g.id +
              "　" +
              g.faces.length +
              "枚" +
              (duplicates.length
                ? "　重複　" + duplicates.map((f) => f.id).join("、")
                : ""),
          ),
        );
      }
      const replace = el("input");
      replace.type = "checkbox";
      if (conflicts) {
        const label = el(
          "label",
          "重複した画像を差し替える（" + conflicts + "枚）",
          "flex",
        );
        label.prepend(replace);
        review.append(label);
      }
      const actions = el("div", "", "flex");
      actions.append(
        btn("キャンセル", () => review.close()),
        btn(
          "一括登録",
          () => {
            review.close();
            modal.close();
            change(() => {
              s.actors = mergeCharacters(s.actors, groups, replace.checked);
            }, false);
            manage(actor(groups[0].id));
          },
          "primary",
        ),
      );
      review.append(actions);
      review.onclose = () => review.remove();
      document.body.append(review);
      review.showModal();
    };
    bar.append(button, input);
  }
  box.append(el("strong", "一括取り込み"), bar, info, status);
  return box;
}

function manage(a, prefill = "") {
  dialog("キャラクター管理");
  const top = el("div", "", "flex"),
    sel = el("select");
  sel.add(new Option("新規登録", "-1"));
  s.actors.forEach((c, i) =>
    sel.add(new Option(c.name + "　(" + c.id + ")", i)),
  );
  sel.value = s.actors.indexOf(a);
  sel.onchange = () => manage(s.actors[sel.value]);
  top.append(
    sel,
    btn("＋ 新規登録", () => manage()),
  );
  modal.append(bulkControls(), top);
  let id = el("input"),
    name = el("input"),
    faces = [...(a?.faces || [])];
  id.value = a?.id ?? prefill;
  name.value = a?.name || "";
  for (let [title, item] of [
    ["キャラクターID", id],
    ["表示名", name],
  ]) {
    let l = el("p", title, "flex");
    l.append(item);
    modal.append(l);
  }
  let upload = el("input");
  upload.type = "file";
  upload.multiple = true;
  upload.accept = "image/*";
  upload.hidden = true;
  let add = btn("＋ 表情画像を追加", () => upload.click()),
    grid = el("div", "", "tiles"),
    error = el("p", "", "bad"),
    bottom = el("div", "", "flex");
  modal.append(add, upload, grid, error, bottom);
  function draw() {
    grid.replaceChildren();
    faces.forEach((f, i) => {
      let item = el("div", "", "tile");
      item.title = f.id;
      item.append(
        image(f),
        el("span", f.id),
        btn("×", () => {
          faces.splice(i, 1);
          draw();
        }),
      );
      grid.append(item);
    });
  }
  draw();
  upload.onchange = async () => {
    let errs = [];
    add.disabled = submit.disabled = true;
    for (let file of upload.files) {
      const key = file.name.replace(/\.[^.]*$/, "");
      if (!key || faces.some((f) => f.id === key)) {
        errs.push("表情IDが空または重複　" + file.name);
        continue;
      }
      try {
        await verifyImage(file);
        faces.push({ id: key, blob: file.slice(0, file.size, file.type) });
      } catch {
        errs.push("画像エラー　" + file.name);
      }
    }
    upload.value = "";
    error.textContent = errs.join(" / ");
    draw();
    add.disabled = submit.disabled = false;
  };
  if (a)
    bottom.append(
      btn(
        "キャラクター削除",
        () => {
          if (
            confirm("「" + a.name + "」を削除しますか？ 会話内のIDは保持します")
          ) {
            modal.close();
            change(() => (s.actors = s.actors.filter((c) => c !== a)), false);
          }
        },
        "bad",
      ),
    );
  let submit = btn(
    "保存",
    () => {
      let next = { id: id.value.trim(), name: name.value.trim(), faces };
      if (!next.id || !next.name) {
        error.textContent = "IDと表示名を入力してください";
        return;
      }
      if (actor(next.id) && actor(next.id) !== a) {
        error.textContent = "キャラクターIDが重複しています";
        return;
      }
      modal.close();
      change(() => {
        s.actors = a
          ? s.actors.map((c) => (c === a ? next : c))
          : [...s.actors, next];
        if (a) for (let r of s.rows) if (r.actor === a.id) r.actor = next.id;
      }, false);
    },
    "primary",
  );
  bottom.append(el("i"), submit);
}
$("open").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  let file = e.target.files[0];
  if (!file) return;
  e.target.value = "";
  try {
    if (!file.name.toLowerCase().endsWith(".scene.json")) {
      throw Error("拡張子が .scene.json のファイルを選んでください");
    }
    const source = s;
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data)) throw Error("配列が必要です");
    const rows = data.map((v, i) => {
      if (
        !v ||
        !["actor", "face", "text"].every((k) => typeof v[k] === "string")
      )
        throw Error(i + 1 + "行目のactor、face、textには文字列が必要です");
      return { actor: v.actor, face: v.face, text: v.text };
    });
    const base =
      file.name.slice(0, -".scene.json".length).trim().slice(0, 54) ||
      "インポート";
    openScene({ ...newScene(source, uniqueTitle(scenes, base), true), rows });
  } catch (e) {
    alert("読み込み失敗　" + e.message);
  }
};
$("download").onclick = () => {
  let a = el("a");
  a.download = s.title.replace(/[\\/:*?"<>|]/g, "_") + ".scene.json";
  a.href = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          s.rows.map(({ actor, face, text }) => ({ actor, face, text })),
          null,
          2,
        ),
      ],
      { type: "application/json;charset=utf-8" },
    ),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
};
function drawTabs() {
  const bar = $("scene-list");
  bar.replaceChildren();
  scenes.forEach((scene, index) => {
    const group = el("div", "", scene === s ? "scene-tab chosen" : "scene-tab");
    const tab = btn(
      scene.title,
      () => {
        if (s === scene) return;
        activate(scene);
        save();
      },
      "scene-link",
    );
    tab.title = scene.title;
    tab.setAttribute("aria-pressed", String(scene === s));
    tab.ondblclick = () => editScene("rename");
    group.append(tab);
    if (s === scene) {
      const rename = btn("", () => editScene("rename"), "tab-action");
      rename.innerHTML = icon("pencil");
      rename.ariaLabel = rename.title = "会話名を変更";
      group.append(rename);
    }
    if (scenes.length > 1) {
      const close = btn("×", () => removeScene(index), "tab-action");
      close.ariaLabel = close.title = scene.title + " を閉じる";
      group.append(close);
    }
    bar.append(group);
  });
  revealTab();
}
function revealTab() {
  const bar = $("scene-list");
  const active = bar.querySelector(".chosen");
  if (!active) return;
  if (active.offsetLeft < bar.scrollLeft) bar.scrollLeft = active.offsetLeft;
  else if (
    active.offsetLeft + active.offsetWidth >
    bar.scrollLeft + bar.clientWidth
  )
    bar.scrollLeft = active.offsetLeft + active.offsetWidth - bar.clientWidth;
}
function removeScene(index) {
  const scene = scenes[index];
  dialog("会話を閉じる");
  modal.append(
    el(
      "p",
      "「" +
        scene.title +
        "」の会話と、このタブだけで使っている画像をブラウザから削除します。元には戻せません。",
    ),
  );
  const actions = el("div", "", "flex");
  actions.append(
    btn("キャンセル", () => modal.close()),
    btn(
      "削除して閉じる",
      () => {
        modal.close();
        scenes.splice(index, 1);
        if (scene === s) activate(scenes[Math.min(index, scenes.length - 1)]);
        else drawTabs();
        releaseImages();
        save();
      },
      "bad",
    ),
  );
  modal.append(actions);
}
function releaseImages() {
  const keep = new Set(
    scenes.flatMap((scene) =>
      scene.actors.flatMap((a) => a.faces.map((f) => f.blob)),
    ),
  );
  for (const [blob, url] of urls)
    if (!keep.has(blob)) {
      URL.revokeObjectURL(url);
      urls.delete(blob);
    }
}
function nextTitle() {
  let n = 1;
  while (scenes.some((scene) => scene.title === "会話 " + n)) n++;
  return "会話 " + n;
}
function openScene(scene) {
  scenes.push(scene);
  activate(scene);
  save();
}
function editScene(mode = "new") {
  if (!s) return;
  const rename = mode === "rename",
    duplicate = mode === "copy";
  dialog(rename ? "会話名を変更" : duplicate ? "タブを複製" : "新しい会話");
  const form = el("form", "", "scene-form");
  const name = el("input");
  name.value = rename
    ? s.title
    : duplicate
      ? uniqueTitle(scenes, s.title.slice(0, 55) + "のコピー")
      : nextTitle();
  name.required = true;
  name.maxLength = 60;
  name.ariaLabel = "会話名";
  const title = el("label", "会話名");
  title.append(name);
  form.append(title);
  const inherit = el("input");
  inherit.type = "checkbox";
  const count = userCharacters(s).length;
  inherit.checked = count > 0;
  const partial = el("input");
  if (duplicate) {
    const choices = el("fieldset", "", "copy-options");
    choices.append(el("legend", "複製する範囲"));
    const all = el("input");
    all.checked = true;
    for (const [radio, caption] of [
      [all, "すべての行（" + s.rows.length + "行）"],
      [partial, "選択行まで（" + (s.at + 1) + "行目を含む）"],
    ]) {
      if (radio === partial && !current()) continue;
      radio.type = "radio";
      radio.name = "scope";
      radio.value = radio === partial ? "part" : "all";
      const label = el("label");
      label.append(radio, el("span", caption));
      choices.append(label);
      if (radio === partial) {
        const excerpt = el(
          "small",
          current().text || "（空のセリフ）",
          "branch-text",
        );
        choices.append(excerpt);
      }
    }
    form.append(
      choices,
      el(
        "small",
        "キャラクターと設定も引き継ぎます。複製後の編集は元のタブに影響しません。",
      ),
    );
  } else if (!rename) {
    const label = el(
      "label",
      "登録したキャラクターを引き継ぐ（" + count + "人）",
      "inherit",
    );
    label.prepend(inherit);
    if (count)
      form.append(
        label,
        el(
          "small",
          "チェックを外すと、キャラクターなしで始めます。元のタブには影響しません。",
        ),
      );
    else
      form.append(
        el(
          "small",
          "ナレーションだけで始めます。キャラクターは後から登録できます。",
        ),
      );
    const usage = storage?.usage();
    if (usage) {
      const size =
        usage.bytes < 1048576
          ? Math.ceil(usage.bytes / 1024) + " KB"
          : (usage.bytes / 1048576).toFixed(1) + " MB";
      form.append(
        el(
          "p",
          "保存済み画像　" + usage.count + "枚 ・ " + size + "（全タブ合計）",
          "usage",
        ),
        el("small", "同じ画像はタブを増やしても1枚分だけ保存します。"),
      );
    }
  }
  const actions = el("div", "", "flex");
  const cancel = btn("キャンセル", () => modal.close());
  cancel.type = "button";
  const submit = el(
    "button",
    rename ? "変更" : duplicate ? "複製" : "新しいタブで作成",
    "primary",
  );
  actions.append(cancel, submit);
  form.append(actions);
  form.onsubmit = (e) => {
    e.preventDefault();
    const text = name.value.trim();
    if (
      !text ||
      scenes.some((scene) => scene.title === text && (!rename || scene !== s))
    ) {
      name.setCustomValidity(
        text ? "同じ名前の会話があります" : "会話名を入力してください",
      );
      name.reportValidity();
      return;
    }
    modal.close();
    if (rename) {
      s.title = text;
      drawTabs();
      save();
    } else if (duplicate) {
      const copy = duplicateScene(s, text, partial.checked);
      scenes.splice(scenes.indexOf(s) + 1, 0, copy);
      activate(copy);
      save();
      const field = $("rows").children[s.at]?.querySelector("textarea");
      if (field) {
        field.focus({ preventScroll: true });
        field.setSelectionRange(field.value.length, field.value.length);
        field.scrollIntoView({ block: "nearest" });
      }
    } else openScene(newScene(s, text, inherit.checked));
  };
  name.oninput = () => name.setCustomValidity("");
  modal.append(form);
  name.focus();
  name.select();
}
$("fresh").onclick = $("new-tab").onclick = () => editScene();
$("copy-tab").onclick = () => editScene("copy");
$("tutorial").onclick = () => {
  if (!s) return;
  const guide = ensureTutorial(scenes, sample());
  guide.at = guide.selected = 0;
  activate(guide);
  $("sheet").scrollTop = 0;
  save();
};
