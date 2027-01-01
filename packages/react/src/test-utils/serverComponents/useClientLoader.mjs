/**
 * A Node module hook doing what a React Server Components bundler does with a
 * `"use client"` module in the server's module graph: each of its exports
 * becomes a client reference, which React's server renderer writes into the
 * payload instead of running the component. Its id is the module's URL.
 */
export async function load(url, context, nextLoad) {
  const result = await nextLoad(url, context);
  if (result.format !== "module" || result.source === undefined) {
    return result;
  }
  const source = String(result.source);
  if (!/^\s*["']use client["']/.test(source)) {
    return result;
  }
  const names = Array.from(
    source.matchAll(/^export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+)/gm),
    match => match[1],
  );
  const references = names.map(
    name =>
      `export const ${name} = createClientReference(${JSON.stringify(url)}, ${JSON.stringify(name)}, []);`,
  );
  return {
    format: "module",
    shortCircuit: true,
    source: [
      'import { createClientReference } from "react-server-dom-parcel/server";',
      ...references,
    ].join("\n"),
  };
}
