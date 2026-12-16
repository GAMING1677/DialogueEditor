// Keep the original database and store so migration is a single atomic write.
const hashes = new WeakMap();
async function imageKey(blob) {
  if (!hashes.has(blob)) {
    const bytes = await blob.arrayBuffer();
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    hashes.set(
      blob,
      "image:" +
        Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join(""),
    );
  }
  return hashes.get(blob);
}

export function newScene(source, title, inherit) {
  const { frames, fps, width, lines, showFace } = source;
  return {
    id: crypto.randomUUID(),
    title,
    frames,
    fps,
    width,
    lines,
    showFace,
    actors: inherit ? [...source.actors] : [],
    rows: [{ actor: "", face: "", text: "" }],
    at: 0,
    selected: 0,
    rewind: "scene",
  };
}

export function workspaceStore(db) {
  let revision = 0;
  // The committed index contains references, never the blobs themselves.
  let committed = new Map();
  let images = new Map();

  async function load() {
    const records = await new Promise((resolve, reject) => {
      const tx = db.transaction("data");
      const store = tx.objectStore("data");
      const keys = store.getAllKeys(),
        values = store.getAll();
      tx.oncomplete = () =>
        resolve(new Map(keys.result.map((key, i) => [key, values.result[i]])));
      tx.onabort = () => reject(tx.error);
    });
    const index = records.get(1);
    if (!index) return null;
    if (!index.tabs) {
      return {
        scenes: [{ ...index, id: crypto.randomUUID(), title: "会話 1" }],
        active: 0,
        legacy: true,
      };
    }
    revision = index.revision;
    const scenes = index.tabs.map(({ id, refs }) => {
      const scene = records.get(id);
      committed.set(id, refs);
      for (const actor of scene.actors)
        for (const face of actor.faces) {
          const blob = records.get(face.key);
          if (!blob) throw Error("保存された表情画像が見つかりません");
          images.set(face.key, blob.size);
          hashes.set(blob, face.key);
          face.blob = blob;
          delete face.key;
        }
      return scene;
    });
    return { scenes, active: index.active };
  }

  async function write(scenes, active, changed) {
    const pending = new Map();
    const docs = new Map();
    const tabs = [];
    for (const scene of scenes) {
      if (!changed.has(scene.id) && committed.has(scene.id)) {
        tabs.push({ id: scene.id, refs: committed.get(scene.id) });
        continue;
      }
      const refs = new Set();
      const actors = [];
      for (const actor of scene.actors) {
        const faces = [];
        for (const { id, blob } of actor.faces) {
          const key = await imageKey(blob);
          if (!images.has(key)) pending.set(key, blob);
          refs.add(key);
          faces.push({ id, key });
        }
        actors.push({ ...actor, faces });
      }
      docs.set(scene.id, { ...scene, actors });
      tabs.push({ id: scene.id, refs: [...refs] });
    }
    const live = new Set(tabs.flatMap((t) => t.refs));
    const next = new Map(tabs.map((t) => [t.id, t.refs]));
    await new Promise((resolve, reject) => {
      const tx = db.transaction("data", "readwrite");
      const store = tx.objectStore("data");
      const check = store.get(1);
      let failure;
      check.onsuccess = () => {
        try {
          if ((check.result?.revision ?? 0) !== revision)
            throw Error(
              "別の画面で更新されました。JSONを保存して再読み込みしてください",
            );
          for (const key of images.keys())
            if (!live.has(key)) store.delete(key);
          for (const id of committed.keys())
            if (!next.has(id)) store.delete(id);
          for (const [key, blob] of pending) store.put(blob, key);
          for (const [key, doc] of docs) store.put(doc, key);
          store.put({ tabs, active, revision: revision + 1 }, 1);
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(failure ?? tx.error);
    });
    revision++;
    committed = next;
    images = new Map(
      [...live].map((key) => [key, images.get(key) ?? pending.get(key).size]),
    );
  }
  return {
    load,
    write,
    usage: () => ({
      count: images.size,
      bytes: [...images.values()].reduce((a, b) => a + b, 0),
    }),
  };
}
