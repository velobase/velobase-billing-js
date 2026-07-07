import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const forbidden = [
  "api-v7r4q.velobase.dev",
  "dev.velobase.dev",
  "dev-veloagent.velobase.dev",
];

const files = [
  "src/client.ts",
  "dist/index.js",
  "dist/index.mjs",
  "dist/index.d.ts",
  "dist/index.d.mts",
];

const hits = [];

for (const file of files) {
  const path = join(process.cwd(), file);
  if (!existsSync(path)) continue;

  const content = readFileSync(path, "utf8");
  for (const value of forbidden) {
    if (content.includes(value)) {
      hits.push(`${file}: contains ${value}`);
    }
  }
}

if (hits.length > 0) {
  console.error(
    [
      "Release safety check failed: SDK default/public artifacts must not point at dev hosts.",
      ...hits,
    ].join("\n"),
  );
  process.exit(1);
}

console.log("Release safety check passed.");
