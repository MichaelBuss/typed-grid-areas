/**
 * A clean consumer project for the packed-package specs: packages packed as
 * `npm publish` does and unpacked into its `node_modules`. Node-only: import
 * it from a `*.node.spec.ts`, in a project whose `globalSetup` is
 * `./packOnce.ts`, which packs the packages.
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
import { inject } from "vitest";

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

/** A package packed by `./packOnce.ts`. */
export type Packed = {
  /** The tarball's path. */
  tarball: string;
  /** The files in the tarball, as `npm pack --json` lists them. */
  files: string[];
};

declare module "vitest" {
  interface ProvidedContext {
    /** Set by `./packOnce.ts`: each packed package, by its folder's real path. */
    packed: Record<string, Packed>;
  }
}

export type Consumer = {
  /** The project's directory. */
  dir: string;
  /** Unpacks the package in `packageDir`, packed by `./packOnce.ts`, as `node_modules/<name>`. */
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
      const pack = inject("packed")?.[realpathSync(source)];
      if (!pack) {
        throw new Error(`${source} isn't packed: add ./packOnce.ts to this project's globalSetup`);
      }
      const installed = join(dir, "node_modules", name);
      mkdirSync(installed, { recursive: true });
      execFileSync("tar", ["-xzf", pack.tarball, "-C", installed, "--strip-components=1"]);
      return {
        files: pack.files,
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
