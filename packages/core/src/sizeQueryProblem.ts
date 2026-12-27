/**
 * The runtime checks of size query text: the structure the types also check
 * (`template/sizeQueryTypes.ts`), and the values they don't.
 */
import { SIZE_FEATURES, SizeFeature } from "./types.ts";

const NUMBER = String.raw`\+?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?`;
const LENGTH = new RegExp(
  `^(?:0|${NUMBER}(?:px|r?em|r?ex|r?ch|r?cap|r?ic|r?lh|[sld]?v(?:w|h|i|b|min|max)|cq(?:w|h|i|b|min|max)|cm|mm|q|in|pt|pc))$`,
  "i",
);
const RATIO = new RegExp(`^${NUMBER}(?:\\s*/\\s*${NUMBER})?$`);
/** A math function, whose contents are left to the browser. */
const MATH =
  /^(?:calc|min|max|clamp|round|mod|rem|abs|sign|pow|sqrt|hypot|log|exp|sin|cos|tan|asin|acos|atan2?)\(.*\)$/is;

function isValue(feature: string, value: string): boolean {
  if (feature === "orientation") {
    return /^(?:portrait|landscape)$/i.test(value);
  }
  return MATH.test(value) || (feature.endsWith("aspect-ratio") ? RATIO : LENGTH).test(value);
}

/** The index of the parenthesis closing the one `text` starts with, or -1. */
function closingIndex(text: string): number {
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "(") {
      depth++;
    } else if (text[i] === ")" && --depth === 0) {
      return i;
    }
  }
  return -1;
}

function termProblem(term: string): string | undefined {
  if (term.startsWith("(")) {
    return sizeQueryProblem(term);
  }
  const colon = term.indexOf(":");
  const feature = term.slice(0, colon).trim();
  const value = term.slice(colon + 1).trim();
  if (colon === -1 || value === "") {
    return `Expected "(feature: value)", got "(${term})".`;
  }
  if (!SIZE_FEATURES.includes(feature.toLowerCase() as SizeFeature)) {
    return `Unknown feature "${feature}". A size query can use ${SIZE_FEATURES.join(", ")}.`;
  }
  return isValue(feature.toLowerCase(), value)
    ? undefined
    : `Bad value "${value}" for "${feature}".`;
}

/** The first thing wrong with a size query's text, or undefined when nothing is. */
export function sizeQueryProblem(query: string): string | undefined {
  let rest = query.trim();
  let joiner: string | undefined;
  for (;;) {
    if (!rest.startsWith("(")) {
      return `Expected a "(feature: value)" term in parentheses.`;
    }
    const end = closingIndex(rest);
    if (end === -1) {
      return "Unbalanced parentheses.";
    }
    const problem = termProblem(rest.slice(1, end).trim());
    if (problem !== undefined) {
      return problem;
    }
    rest = rest.slice(end + 1).trim();
    if (rest === "") {
      return undefined;
    }
    if (rest.startsWith(")")) {
      return "Unbalanced parentheses.";
    }
    const word = /^(and|or)\s+/i.exec(rest);
    if (word === null) {
      return `Join terms with "and" or "or".`;
    }
    const next = (word[1] as string).toLowerCase();
    if (joiner !== undefined && joiner !== next) {
      return `Don't mix "and" and "or" without parentheses.`;
    }
    joiner = next;
    rest = rest.slice(word[0].length);
  }
}
