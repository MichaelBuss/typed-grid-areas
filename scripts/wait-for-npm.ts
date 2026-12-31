#!/usr/bin/env node
// Waits until npm shows every package version this release just published.
// npm can take a few minutes to show a new version, and the example apps
// install from npm, so the examples job runs after this. The released
// versions are the `<name>@<version>` tags scripts/release.ts put on HEAD.

import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export type Release = { name: string; version: string };

/** `@scope/name@1.2.3` → name and version. Anything that isn't a release tag gives undefined. */
export function parseReleaseTag(tag: string): Release | undefined {
  const at = tag.lastIndexOf("@");
  if (at <= 0) {
    return undefined;
  }
  const name = tag.slice(0, at);
  const version = tag.slice(at + 1);
  return /^\d+\.\d+\.\d+/.test(version) ? { name, version } : undefined;
}

export type WaitOptions = {
  releases: readonly Release[];
  /** Whether `npm view <name>@<version>` answers. */
  isLive: (release: Release) => boolean;
  sleep: (ms: number) => Promise<void>;
  log: (text: string) => void;
  intervalMs: number;
  /** How many checks to make before giving up. */
  attempts: number;
};

/** The releases still missing from npm after the last check; empty when all are live. */
export async function waitForNpm(options: WaitOptions): Promise<Release[]> {
  let missing = [...options.releases];
  for (let attempt = 1; attempt <= options.attempts; attempt++) {
    missing = missing.filter(release => !options.isLive(release));
    if (missing.length === 0) {
      return [];
    }
    options.log(
      `Waiting for npm (${attempt}/${options.attempts}): ${missing.map(r => `${r.name}@${r.version}`).join(", ")}\n`,
    );
    if (attempt < options.attempts) {
      await options.sleep(options.intervalMs);
    }
  }
  return missing;
}

function isCliEntry(): boolean {
  const argv1 = process.argv[1];
  if (argv1 === undefined) {
    return false;
  }
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(argv1);
  } catch {
    return import.meta.url === pathToFileURL(resolve(argv1)).href;
  }
}

if (isCliEntry()) {
  const tags = spawnSync("git", ["tag", "--points-at", "HEAD"], { encoding: "utf8" });
  const releases = tags.stdout
    .split("\n")
    .map(parseReleaseTag)
    .filter(release => release !== undefined);
  const missing = await waitForNpm({
    releases,
    isLive: ({ name, version }) =>
      spawnSync("npm", ["view", `${name}@${version}`, "version"], { encoding: "utf8" }).status ===
      0,
    sleep: ms => new Promise(done => setTimeout(done, ms)),
    log: text => process.stdout.write(text),
    intervalMs: 15_000,
    attempts: 24, // about 6 minutes
  });
  if (missing.length > 0) {
    process.stderr.write(
      `npm still does not show ${missing.map(r => `${r.name}@${r.version}`).join(", ")}.\n`,
    );
    process.exitCode = 1;
  } else {
    process.stdout.write(`npm shows all ${releases.length} released versions.\n`);
  }
}
