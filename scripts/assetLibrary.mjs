#!/usr/bin/env node
import { loadAssetCatalog, searchAssetLibrary } from "../src/lib/assets/assetLibrary.mjs";

const args = process.argv.slice(2);
const cmd = args[0] || "list";
if (cmd === "search") {
  const typeIdx = args.indexOf("--type");
  const topicIdx = args.indexOf("--topic");
  const res = searchAssetLibrary({
    type: typeIdx >= 0 ? args[typeIdx + 1] : undefined,
    topic: topicIdx >= 0 ? args[topicIdx + 1] : "",
  });
  console.log(JSON.stringify(res, null, 2));
} else {
  console.log(JSON.stringify(loadAssetCatalog(), null, 2));
}
