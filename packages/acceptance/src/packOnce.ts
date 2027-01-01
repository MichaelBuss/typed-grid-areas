/**
 * A Vitest global setup for a package's `node` project: packs the core and
 * the package, one after the other, once per run. The specs then unpack
 * these tarballs with `packAndInstall` (`./packaging.ts`).
 *
 * Why once: each `npm pack` runs the package's `prepack`, which rebuilds
 * `dist/` and copies the README in place. Two spec files that pack the same
 * package in parallel workers let one rewrite a file while the other reads
 * it into its tarball, and npm stops with "encountered unexpected EOF".
 *
 * In watch mode the tarballs are not packed again: restart to see changes.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { TestProject } from "vitest/node";
import type { Packed } from "./packaging.ts";

export default function packOnce(project: TestProject): () => void {
  const destination = mkdtempSync(join(tmpdir(), "typed-grid-areas-packed-"));
  const root = project.config.root;
  const packed: Record<string, Packed> = {};
  for (const source of [resolve(root, "..", "core"), root]) {
    const [pack] = JSON.parse(
      execFileSync("npm", ["pack", "--json", "--pack-destination", destination], {
        cwd: source,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }),
    ) as Array<{ filename: string; files: Array<{ path: string }> }>;
    packed[realpathSync(source)] = {
      tarball: join(destination, pack!.filename),
      files: pack!.files.map(file => file.path),
    };
  }
  project.provide("packed", packed);
  return () => rmSync(destination, { recursive: true, force: true });
}
