import { indexedDB } from "fake-indexeddb";
import { test } from "node:test";
import assert from "node:assert/strict";
import { newScene, workspaceStore } from "./workspace.js";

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
