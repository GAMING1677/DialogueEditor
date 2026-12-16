import { indexedDB } from "fake-indexeddb";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  markSamples,
  newScene,
  workspaceStore,
  duplicateScene,
  ensureTutorial,
} from "./workspace.js";

async function database() {
  const req = indexedDB.open(crypto.randomUUID(), 1);
  req.onupgradeneeded = () => req.result.createObjectStore("data");
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
const example = () => ({
  actors: [
    { id: "a", name: "A", faces: [{ id: "smile", blob: new Blob(["image"]) }] },
  ],
  rows: [{ actor: "a", face: "smile", text: "最初", anchor: true }],
  at: 0,
  frames: 4,
});
test("旧版の会話、画像、アンカーを移行して保持", async () => {
  const db = await database();
  db.transaction("data", "readwrite").objectStore("data").put(example(), 1);
  const storage = workspaceStore(db);
  const { legacy, scenes } = await storage.load();
  assert.ok(legacy);
  await storage.write(scenes, 0, new Set([scenes[0].id]));
  const restored = await workspaceStore(db).load();
  assert.deepEqual(restored.scenes[0].rows, example().rows);
  assert.equal(
    await restored.scenes[0].actors[0].faces[0].blob.text(),
    "image",
  );
  db.close();
});
test("複数会話で同じ画像を共有し、最後の参照がなくなるまで保持", async () => {
  const db = await database();
  const storage = workspaceStore(db);
  const a = { ...example(), id: "a", title: "A" };
  const b = newScene(a, "B", true),
    c = newScene(a, "C", false);
  assert.equal(c.actors.length, 0);
  assert.equal(b.rows[0].text, "");
  const d = { ...example(), id: "d", title: "D" };
  const docs = [a, b, c, d];
  await storage.write(docs, 2, new Set(docs.map((s) => s.id)));
  assert.deepEqual(storage.usage(), { count: 1, bytes: 5 });
  b.rows[0].text = "別のシーン";
  await storage.write([b, c], 0, new Set([b.id]));
  const restored = await workspaceStore(db).load();
  assert.equal(restored.active, 0);
  assert.equal(restored.scenes[0].rows[0].text, "別のシーン");
  assert.equal(
    await restored.scenes[0].actors[0].faces[0].blob.text(),
    "image",
  );
  assert.equal(restored.scenes[1].actors.length, 0);
  await storage.write([c], 0, new Set([c.id]));
  assert.equal(storage.usage().count, 0);
  const read = db.transaction("data").objectStore("data").getAllKeys();
  await new Promise((resolve) => {
    read.onsuccess = resolve;
  });
  assert.deepEqual(read.result, [1, c.id]);
  db.close();
});
test("別画面の更新を古いタブで上書きしない", async () => {
  const db = await database();
  const first = workspaceStore(db),
    second = workspaceStore(db);
  const a = { ...example(), id: "a", title: "A" };
  await first.write([a], 0, new Set(["a"]));
  const { scenes } = await second.load();
  a.title = "更新";
  await first.write([a], 0, new Set(["a"]));
  await assert.rejects(second.write(scenes, 0, new Set(["a"])), /別の画面/);
  assert.equal((await workspaceStore(db).load()).scenes[0].title, "更新");
  db.close();
});

test("全行の複製はキャラクター・セリフの編集が独立し、画像だけ共有", async () => {
  const src = {
    ...example(),
    title: "会話",
    tutorial: true,
    selected: 0,
    rewind: "anchor",
    showFace: true,
  };
  const copy = duplicateScene(src, "別案");
  assert.notEqual(src.id, copy.id);
  assert.equal(copy.tutorial, undefined);
  assert.deepEqual(copy.rows, src.rows);
  assert.equal(copy.rewind, "anchor");
  assert.equal(copy.showFace, true);
  assert.equal(copy.actors[0].faces[0].blob, src.actors[0].faces[0].blob);
  copy.actors[0].faces[0].id = "normal";
  copy.rows[0].text = "変更";
  assert.equal(src.rows[0].text, "最初");
  assert.equal(src.actors[0].faces[0].id, "smile");
});
test("途中までの複製では選択行を含み、範囲外のアンカーは引き継がない", async () => {
  const src = { ...example(), rewind: "anchor", selected: 0, at: 1 };
  delete src.rows[0].anchor;
  src.rows.push(
    { actor: "", face: "", text: "分岐点" },
    { actor: "a", face: "smile", text: "後半", anchor: true },
  );
  const copy = duplicateScene(src, "分岐", true);
  assert.deepEqual(copy.rows, src.rows.slice(0, 2));
  assert.equal(copy.selected, 1);
  assert.equal(copy.rewind, "scene");
  assert.equal(src.rows.length, 3);
  const db = await database();
  const store = workspaceStore(db);
  src.id = "a";
  await store.write([src, copy], 1, new Set(["a", copy.id]));
  assert.equal(store.usage().count, 1);
  const saved = await workspaceStore(db).load();
  assert.equal(saved.active, 1);
  assert.equal(saved.scenes[1].rows.length, 2);
  assert.equal(saved.introSeen, true);
  db.close();
});
test("旧データに紹介を追加し、編集した紹介は残して原文を開き直せる", () => {
  const guide = () => ({
    ...example(),
    tutorial: true,
    title: "はじめての会話",
  });
  const scenes = [example()];
  const first = ensureTutorial(scenes, guide());
  assert.equal(ensureTutorial(scenes, guide()), first);
  assert.equal(scenes.length, 2);
  first.rows[0].text = "私の会話";
  const restored = ensureTutorial(scenes, guide());
  assert.equal(restored.rows[0].text, "最初");
  assert.equal(first.rows[0].text, "私の会話");
  assert.equal(restored.title, "はじめての会話 (2)");
  assert.equal(scenes.length, 3);
});
test("紹介の人物は新規会話に入れず、複製したセリフに必要な場合だけ残す", async () => {
  const src = example();
  src.actors.push({ ...example().actors[0], id: "b", name: "追加" });
  await markSamples([src], example().actors);
  assert.deepEqual(
    newScene(src, "次", true).actors.map((a) => a.id),
    ["b"],
  );
  assert.equal(duplicateScene(src, "複製").actors.length, 2);
  src.rows[0].actor = "b";
  assert.deepEqual(
    duplicateScene(src, "複製").actors.map((a) => a.id),
    ["b"],
  );
  const custom = example();
  custom.actors[0].faces[0].blob = new Blob(["other"]);
  await markSamples([custom], example().actors);
  assert.equal(newScene(custom, "別", true).actors.length, 1);
});
