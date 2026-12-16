const types = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  bmp: "image/bmp",
  svg: "image/svg+xml",
};
const limit = 256 * 1024 * 1024;
const tooLarge = () =>
  new Error(
    "一度に取り込める画像は合計256 MiB、1000枚までです。分けてお試しください。",
  );

export async function readCharacters(files, zip, verify) {
  const groups = new Map();
  let bytes = 0,
    count = 0;
  async function add(path, fallback, size, read) {
    const parts = path.replaceAll("\\", "/").split("/");
    if (parts.some((x) => !x || x.startsWith(".") || x === "__MACOSX")) return;
    const name = parts.pop();
    const m = /^(.+)\.([a-z0-9]+)$/i.exec(name);
    if (!m || !Object.hasOwn(types, m[2].toLowerCase())) return;
    const id = (parts.at(-1) ?? fallback).trim().normalize();
    const key = m[1].trim().normalize();
    if (!key || !id) throw Error("名前を確認してください　" + path);
    if (!groups.has(id)) groups.set(id, { id, name: id, faces: [] });
    const group = groups.get(id);
    if (group.faces.some((f) => f.id === key))
      throw Error("表情IDが重複しています　" + id + " / " + key);
    bytes += size;
    if (
      ++count > 1000 ||
      bytes > limit ||
      !Number.isSafeInteger(size) ||
      size < 0
    )
      throw tooLarge();
    const blob = await read(types[m[2].toLowerCase()]);
    try {
      await verify(blob);
    } catch {
      throw Error("画像を読み込めません　" + path);
    }
    group.faces.push({ id: key, blob });
  }
  if (zip) {
    const file = files[0];
    if (!/\.zip$/i.test(file.name)) throw Error("ZIPファイルを選んでください");
    const { ZipReader, BlobReader } =
      await import("@zip.js/zip.js/index-native.js");
    const reader = new ZipReader(new BlobReader(file), {
      useWebWorkers: false,
    });
    try {
      for await (const entry of reader.getEntriesGenerator()) {
        if (entry.directory) continue;
        await add(
          entry.filename,
          file.name.slice(0, -4),
          entry.uncompressedSize,
          async (type) => {
            if (entry.encrypted)
              throw Error("パスワードなしのZIPを選んでください");
            const chunks = [];
            let length = 0;
            const sink = new WritableStream({
              write(chunk) {
                length += chunk.byteLength;
                if (length > entry.uncompressedSize) throw tooLarge();
                chunks.push(chunk);
              },
            });
            await entry.getData(sink, { checkSignature: true });
            if (length !== entry.uncompressedSize)
              throw Error("ZIPのデータが不完全です");
            return new Blob(chunks, { type });
          },
        );
      }
    } finally {
      await reader.close();
    }
  } else {
    for (const file of files)
      await add(file.webkitRelativePath, "", file.size, (type) =>
        file.slice(0, file.size, type),
      );
  }
  if (!groups.size)
    throw Error(
      "取り込める画像がありません。画像を含むフォルダまたはZIPを選んでください。",
    );
  return [...groups.values()];
}

export function mergeCharacters(actors, incoming, replace) {
  const result = new Map(actors.map((a) => [a.id, a]));
  for (const group of incoming) {
    const old = result.get(group.id);
    if (!old) {
      result.set(group.id, group);
      continue;
    }
    const faces = new Map(old.faces.map((f) => [f.id, f]));
    for (const face of group.faces)
      if (replace || !faces.has(face.id)) faces.set(face.id, face);
    const updated = { ...old, faces: [...faces.values()] };
    if (
      updated.sample &&
      (replace || updated.faces.length !== old.faces.length)
    )
      delete updated.sample;
    result.set(group.id, updated);
  }
  return [...result.values()];
}
