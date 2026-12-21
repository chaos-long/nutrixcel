#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { access, cp, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = process.cwd();
const stage = await mkdtemp(join(tmpdir(), "nutrixcel-pages-"));
const output = join(root, "out");
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "/nutrixcel";
try {
  for (const file of ["src", "public", "package.json", "package-lock.json", "next.config.ts",
    "postcss.config.mjs", "tsconfig.json", "eslint.config.mjs"]) {
    await cp(join(root, file), join(stage, file), {
      recursive: true,
      filter: path => path !== resolve(root, "src/app/api"),
    });
  }
  await symlink(join(root, "node_modules"), join(stage, "node_modules"), "junction");
  const build = spawnSync(process.execPath, [join(root, "node_modules/next/dist/bin/next"), "build"], {
    cwd: stage, stdio: "inherit",
    env: {
      ...process.env,
      AI_PROVIDER: "demo",
      NEXT_TELEMETRY_DISABLED: "1",
      NEXT_STATIC_EXPORT: "true",
      NEXT_PUBLIC_STATIC_EXPORT: "true",
      NEXT_PUBLIC_BASE_PATH: basePath,
    },
  });
  if (build.status !== 0) throw build.error ?? new Error("Static export failed");
  const generated = join(stage, "out");
  await access(join(generated, "demo/index.html"));
  await writeFile(join(generated, ".nojekyll"), "");
  await writeFile(join(generated, ".nutrixcel-static"), basePath);
  // Replace only output marked by our own exporter, never the server checkout.
  try {
    await access(output);
    await access(join(output, ".nutrixcel-static")).catch(() => {
      throw new Error("Existing out/ is not marked as a NutriXcel build. Move it before exporting.");
    });
    await rm(output, { recursive: true });
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  await cp(generated, output, { recursive: true });
} finally {
  await rm(stage, { recursive: true, force: true });
}
