import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BlobReader,
  BlobWriter,
  ZipWriter,
} from "@zip.js/zip.js/index-native.js";
import { readCharacters, mergeCharacters } from "./characters.js";
async function archive(names) {
  const w = new ZipWriter(new BlobWriter(), { useWebWorkers: false });
  for (const name of names) await w.add(name, new BlobReader(new Blob([name])));
  return new File([await w.close()], "美咲.zip");
}
const verify = async (blob) => assert.match(await blob.text(), /png|webp/i);
test("フォルダとZIPで同じキャラクター・表情を登録", async () => {
  const paths = [
    "集合/美咲/笑顔.png",
    "集合/美咲/normal.webp",
    "集合/花/angry.PNG",
    "集合/.DS_Store",
    "__MACOSX/美咲/._test.png",
  ];
  const files = paths.map((p) =>
    Object.assign(new File([p], "a"), { webkitRelativePath: p }),
  );
  const folder = await readCharacters(files, false, verify);
  const zip = await readCharacters([await archive(paths)], true, verify);
  for (const result of [folder, zip]) {
    assert.deepEqual(
      result.map((x) => [x.id, ...x.faces.map((f) => f.id)]),
      [
        ["美咲", "笑顔", "normal"],
        ["花", "angry"],
      ],
    );
    assert.equal(result[0].faces[1].blob.type, "image/webp");
  }
});
test("ZIP直下ではZIP名を使用。既存の表示名を維持し、画像の差し替えは明示時のみ", async () => {
  const incoming = await readCharacters(
    [await archive(["smile.png", "angry.png"])],
    true,
    verify,
  );
  const old = [
    { id: "美咲", name: "みさき", faces: [{ id: "smile", blob: "old" }] },
  ];
  assert.equal(mergeCharacters(old, incoming, false)[0].faces[0].blob, "old");
  const [merged] = mergeCharacters(old, incoming, true);
  assert.equal(merged.name, "みさき");
  assert.equal(merged.faces.length, 2);
  assert.equal(await merged.faces[0].blob.text(), "smile.png");
  assert.equal(old[0].faces[0].blob, "old");
});
test("重複ID・破損ZIP・空・容量超過を拒否", async () => {
  await assert.rejects(
    readCharacters([await archive(["a.png", "a.webp"])], true, verify),
    /重複/,
  );
  await assert.rejects(
    readCharacters([new File(["?"], "broken.zip")], true, verify),
  );
  await assert.rejects(readCharacters([], false, verify), /画像がありません/);
  await assert.rejects(
    readCharacters(
      [{ webkitRelativePath: "a/b.png", size: 300 * 1024 * 1024 }],
      false,
      verify,
    ),
    /256/,
  );
});
