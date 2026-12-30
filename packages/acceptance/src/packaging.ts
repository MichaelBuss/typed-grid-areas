/**
 * A clean consumer project for the packed-package specs: packages packed as
 * `npm publish` does and unpacked into its `node_modules`. Node-only: import
 * it from a `*.node.spec.ts`.
 */
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export type Manifest = {
  name: string;
  version: string;
  exports: Record<string, Record<string, string>>;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  /** Octane's own field. */
  octane?: { source?: boolean };
};

export type Consumer = {
  /** The project's directory. */
  dir: string;
  /** Packs the package in `packageDir` and unpacks it as `node_modules/<name>`. */
  packAndInstall: (packageDir: string, name: string) => { files: string[]; manifest: Manifest };
  /** Links a third-party package, from the install the package under test uses. */
  linkInstalled: (name: string) => void;
  remove: () => void;
};

/** A temporary `"type": "module"` project for the package in `packageDir`. */
export function createConsumer(packageDir: string): Consumer {
  const dir = mkdtempSync(join(tmpdir(), "typed-grid-areas-consumer-"));
  const require = createRequire(join(packageDir, "package.json"));
  writeFileSync(join(dir, "package.json"), JSON.stringify({ type: "module" }));

  return {
    dir,
    packAndInstall(source, name) {
      const [pack] = JSON.parse(
        execFileSync("npm", ["pack", "--json", "--pack-destination", dir], {
          cwd: source,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        }),
      ) as Array<{ filename: string; files: Array<{ path: string }> }>;
      const installed = join(dir, "node_modules", name);
      mkdirSync(installed, { recursive: true });
      execFileSync("tar", [
        "-xzf",
        join(dir, pack!.filename),
        "-C",
        installed,
        "--strip-components=1",
      ]);
      return {
        files: pack!.files.map(file => file.path),
        manifest: JSON.parse(readFileSync(join(installed, "package.json"), "utf8")) as Manifest,
      };
    },
    linkInstalled(name) {
      const link = join(dir, "node_modules", name);
      mkdirSync(dirname(link), { recursive: true });
      const installed = require.resolve
        .paths(name)!
        .map(nodeModules => join(nodeModules, name))
        .find(candidate => existsSync(join(candidate, "package.json")));
      symlinkSync(realpathSync(installed!), link, "dir");
    },
    remove() {
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
