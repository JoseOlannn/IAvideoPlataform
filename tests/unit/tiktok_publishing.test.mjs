import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  buildTikTokInitPayload,
  computeTikTokUploadPlan,
} from "../../src/lib/publishing/core.mjs";

const MB = 1024 * 1024;

test("computeTikTokUploadPlan maneja 14 MB, 64 MB exacto y 75 MB en chunks contiguos", () => {
  const small = computeTikTokUploadPlan(14 * MB);
  assert.equal(small.total_chunk_count, 1);
  assert.equal(small.chunk_size, 14 * MB);
  assert.deepEqual(small.chunks, [{ start: 0, end: 14 * MB - 1, size: 14 * MB }]);

  const exact64 = computeTikTokUploadPlan(64 * MB);
  assert.equal(exact64.total_chunk_count, 1);
  assert.equal(exact64.chunks.length, 1);

  const large = computeTikTokUploadPlan(75 * MB);
  assert.equal(large.total_chunk_count, 7);
  assert.equal(large.chunk_size, 10 * MB);
  assert.equal(large.chunks.length, 7);
  assert.equal(large.chunks[0].start, 0);
  assert.equal(large.chunks[0].size, 10 * MB);
  assert.equal(large.chunks[6].size, 15 * MB);
  assert.equal(large.chunks[6].end, 75 * MB - 1);

  // Verificar contigüidad total sin huecos ni traslapes
  let cursor = 0;
  for (const ch of large.chunks) {
    assert.equal(ch.start, cursor);
    assert.equal(ch.end - ch.start + 1, ch.size);
    cursor = ch.end + 1;
  }
  assert.equal(cursor, 75 * MB);

  assert.throws(() => computeTikTokUploadPlan(0), /positivo/);
});

test("buildTikTokInitPayload genera payloads oficiales para inbox (video.upload) y direct (video.publish)", () => {
  const inbox = buildTikTokInitPayload({
    mode: "inbox",
    videoSizeBytes: 12 * MB,
  });
  assert.equal(
    inbox.endpoint,
    "https://open.tiktokapis.com/v2/post/publish/inbox/video/init/"
  );
  assert.deepEqual(Object.keys(inbox.body), ["source_info"]);
  assert.equal(inbox.body.source_info.source, "FILE_UPLOAD");
  assert.equal(inbox.body.source_info.total_chunk_count, 1);

  assert.throws(
    () =>
      buildTikTokInitPayload({
        mode: "direct",
        videoSizeBytes: 12 * MB,
        title: "Prueba",
        privacyLevel: "",
      }),
    /privacy_level/
  );

  const direct = buildTikTokInitPayload({
    mode: "direct",
    videoSizeBytes: 12 * MB,
    title: "Hola TikTok",
    privacyLevel: "SELF_ONLY",
    disableComment: false,
    disableDuet: true,
    disableStitch: true,
    brandOrganicToggle: true,
  });
  assert.equal(
    direct.endpoint,
    "https://open.tiktokapis.com/v2/post/publish/video/init/"
  );
  assert.equal(direct.body.post_info.title, "Hola TikTok");
  assert.equal(direct.body.post_info.privacy_level, "SELF_ONLY");
  assert.equal(direct.body.post_info.disable_comment, false);
  assert.equal(direct.body.post_info.disable_duet, true);
  assert.equal(direct.body.post_info.disable_stitch, true);
  assert.equal(direct.body.post_info.brand_organic_toggle, true);
  assert.equal(direct.body.post_info.brand_content_toggle, undefined);
});

test("platforms.ts usa endpoints oficiales TikTok v2 y solo campos de user.info.basic", () => {
  const platformsCode = fs.readFileSync(
    path.resolve("src/lib/publishing/platforms.ts"),
    "utf8"
  );
  assert.match(
    platformsCode,
    /open\.tiktokapis\.com\/v2\/user\/info\/\?fields=open_id,union_id,avatar_url,display_name/
  );
  assert.doesNotMatch(
    platformsCode,
    /user\/info\/\?fields=[^"']*username/
  );
  assert.match(
    platformsCode,
    /open\.tiktokapis\.com\/v2\/post\/publish\/creator_info\/query\//
  );
  assert.match(
    platformsCode,
    /open\.tiktokapis\.com\/v2\/post\/publish\/status\/fetch\//
  );
  assert.match(platformsCode, /loadProjectVideoBuffer/);

  const coreCode = fs.readFileSync(
    path.resolve("src/lib/publishing/core.mjs"),
    "utf8"
  );
  assert.match(
    coreCode,
    /open\.tiktokapis\.com\/v2\/post\/publish\/inbox\/video\/init\//
  );
  assert.match(
    coreCode,
    /open\.tiktokapis\.com\/v2\/post\/publish\/video\/init\//
  );
});
