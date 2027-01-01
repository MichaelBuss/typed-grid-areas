/** What the Zero JS page shows: the measured sizes, from `scripts/download-sizes.ts`. */
import sizes from "./zeroJsSizes.json";

export { sizes };

/** Bytes as kB, one decimal. */
export const kB = (bytes: number) => `${(bytes / 1000).toFixed(1)} kB`;
