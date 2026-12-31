/**
 * Precompiles one module: replaces each `defineLayout` call it can evaluate
 * at build time with a precompiled definition, and imports that definition's
 * CSS as a stylesheet. The definition and its CSS come from the core's own
 * `defineLayout` and `generateCss`, so they are what the runtime path makes.
 */
import MagicString, { type SourceMap } from "magic-string";
import { defineLayout, generateCss, gridId, validateGridConfig } from "typed-grid-areas";
import { parseAst } from "vite";
import { definitionInput } from "./definitionInput.ts";
import { type AstNode, type Bindings, evaluate, isNode, isRecord } from "./staticValue.ts";

/** The CSS modules the plugin serves: `virtual:typed-grid-areas/<grid id>.css`. */
export const CSS_MODULE_PREFIX = "virtual:typed-grid-areas/";

const CORE = "typed-grid-areas";
const HELPER = "__typedGridAreasPrecompiled";

export type PrecompileOptions = {
  /** The script's language, when `id` doesn't say (a block of a single-file component). */
  lang?: "js" | "jsx" | "ts" | "tsx";
  /** Distinguishes the helper import where one file has several scripts. */
  helper?: string;
  /** Also put each definition's CSS text in the JavaScript (Lit's shadow roots need it). */
  inlineCss?: boolean;
};

export type Problem = {
  /** 1-based. */
  line: number;
  /** 0-based. */
  column: number;
  message: string;
};

export type Precompiled = {
  /** The module's new code, unless every call was left for the runtime path. */
  transformed: { code: string; map: SourceMap } | undefined;
  /** Each precompiled definition's CSS, by its grid id. */
  stylesheets: Map<string, string>;
  /** `defineLayout` calls left for the runtime path, and why. */
  fallbacks: Array<Problem>;
  /** What `defineLayout` would warn about in development, for the precompiled ones. */
  warnings: Array<Problem>;
};

function lang(id: string): "js" | "jsx" | "ts" | "tsx" {
  const extension = /\.[cm]?([jt]sx?)$/.exec(id)?.[1];
  return extension === "jsx" || extension === "ts" || extension === "tsx" ? extension : "js";
}

function position(code: string, offset: number): { line: number; column: number } {
  const before = code.slice(0, offset);
  const lines = before.split("\n");
  return { line: lines.length, column: lines.at(-1)?.length ?? 0 };
}

/** Every node under `node`, depth first, outside import declarations. */
function* descendants(node: AstNode): Generator<AstNode> {
  for (const value of Object.values(node)) {
    const children = Array.isArray(value) ? value : [value];
    for (const item of children) {
      if (isNode(item) && item.type !== "ImportDeclaration") {
        yield item;
        yield* descendants(item);
      }
    }
  }
}

function nameOf(node: unknown): string | undefined {
  return isRecord(node) && typeof node.name === "string"
    ? node.name
    : isRecord(node) && typeof node.value === "string"
      ? node.value
      : undefined;
}

/** The top-level imports and `const` declarations. */
function topLevel(program: AstNode): {
  bindings: Bindings;
  /** The core's import declarations, with the local names of `defineLayout`. */
  coreImports: Array<{ node: AstNode; defineLayout: Array<string> }>;
} {
  const constants = new Map<string, AstNode>();
  const imports = new Set<string>();
  const coreImports: Array<{ node: AstNode; defineLayout: Array<string> }> = [];
  for (const statement of Array.isArray(program.body) ? program.body : []) {
    if (!isNode(statement)) {
      continue;
    }
    if (statement.type === "ImportDeclaration") {
      const specifiers = Array.isArray(statement.specifiers) ? statement.specifiers : [];
      const local: Array<string> = [];
      for (const specifier of specifiers) {
        const name = isRecord(specifier) ? nameOf(specifier.local) : undefined;
        if (name === undefined || !isRecord(specifier)) {
          continue;
        }
        imports.add(name);
        if (
          specifier.type === "ImportSpecifier" &&
          specifier.importKind !== "type" &&
          nameOf(specifier.imported) === "defineLayout"
        ) {
          local.push(name);
        }
      }
      const source = isRecord(statement.source) ? statement.source.value : undefined;
      if (source === CORE && statement.importKind !== "type") {
        coreImports.push({ node: statement, defineLayout: local });
      }
      continue;
    }
    const declaration =
      statement.type === "ExportNamedDeclaration" && isNode(statement.declaration)
        ? statement.declaration
        : statement;
    if (declaration.type !== "VariableDeclaration" || declaration.kind !== "const") {
      continue;
    }
    for (const declarator of Array.isArray(declaration.declarations)
      ? declaration.declarations
      : []) {
      if (isRecord(declarator) && isNode(declarator.init)) {
        const name = isRecord(declarator.id) ? nameOf(declarator.id) : undefined;
        if (name !== undefined && isRecord(declarator.id) && declarator.id.type === "Identifier") {
          constants.set(name, declarator.init);
        }
      }
    }
  }
  return { bindings: { constants, imports }, coreImports };
}

/** The import declaration without the `defineLayout` specifiers, or "" when nothing is left. */
function importWithout(code: string, declaration: AstNode, removed: ReadonlySet<string>): string {
  const kept = (Array.isArray(declaration.specifiers) ? declaration.specifiers : []).filter(
    specifier => !(isRecord(specifier) && removed.has(nameOf(specifier.local) ?? "")),
  );
  if (kept.length === 0) {
    return "";
  }
  const named = kept.filter(isNode).map(specifier => code.slice(specifier.start, specifier.end));
  return `import { ${named.join(", ")} } from ${JSON.stringify(CORE)};`;
}

/**
 * Precompiles `code`, the module `id`. Returns `undefined` when the module
 * calls no `defineLayout` from the core.
 */
export function precompile(
  code: string,
  id: string,
  options: PrecompileOptions = {},
): Precompiled | undefined {
  const helper = `${HELPER}${options.helper ?? ""}`;
  if (!code.includes("defineLayout")) {
    return undefined;
  }
  const program: unknown = parseAst(code, { lang: options.lang ?? lang(id) }, id);
  if (!isNode(program)) {
    return undefined;
  }
  const { bindings, coreImports } = topLevel(program);
  const names = new Set(coreImports.flatMap(entry => entry.defineLayout));
  if (names.size === 0) {
    return undefined;
  }

  const output = new MagicString(code);
  const stylesheets = new Map<string, string>();
  const fallbacks: Array<Problem> = [];
  const warnings: Array<Problem> = [];
  let references = 0;
  let replaced = 0;

  for (const node of descendants(program)) {
    if (node.type === "Identifier" && names.has(nameOf(node) ?? "")) {
      references++;
    }
    if (node.type !== "CallExpression" || !names.has(nameOf(node.callee) ?? "")) {
      continue;
    }
    const args = Array.isArray(node.arguments) ? node.arguments.filter(isNode) : [];
    const [argument] = args;
    const evaluated =
      argument !== undefined && args.length === 1
        ? evaluate(argument, bindings)
        : ({ ok: false, node, reason: "it doesn't take one argument" } as const);
    const input = evaluated.ok ? definitionInput(evaluated.value) : undefined;
    if (input === undefined) {
      const at = evaluated.ok ? node : evaluated.node;
      const reason = evaluated.ok ? "its argument isn't a definition" : evaluated.reason;
      fallbacks.push({
        ...position(code, at.start),
        message: `defineLayout runs in the browser here, since ${reason}`,
      });
      continue;
    }

    const definition = defineLayout(input);
    const css = generateCss(definition);
    stylesheets.set(gridId(definition), css);
    for (const warning of validateGridConfig(definition)) {
      warnings.push({ ...position(code, node.start), message: `defineLayout: ${warning}` });
    }
    output.overwrite(
      node.start,
      node.end,
      `${helper}(${JSON.stringify(definition)}${options.inlineCss === true ? `, ${JSON.stringify(css)}` : ""})`,
    );
    replaced++;
  }

  if (replaced === 0) {
    return { transformed: undefined, stylesheets, fallbacks, warnings };
  }

  // Each call's callee is one reference; another (`const d = defineLayout`) keeps the import.
  if (references === replaced) {
    for (const entry of coreImports) {
      if (entry.defineLayout.length > 0) {
        output.overwrite(
          entry.node.start,
          entry.node.end,
          importWithout(code, entry.node, new Set(entry.defineLayout)),
        );
      }
    }
  }
  output.prepend(
    `import { precompiledDefinition as ${helper} } from "typed-grid-areas/adapter";\n` +
      [...stylesheets.keys()].map(key => `import "${CSS_MODULE_PREFIX}${key}.css";\n`).join(""),
  );

  return {
    transformed: {
      code: output.toString(),
      map: output.generateMap({ source: id, includeContent: true, hires: true }),
    },
    stylesheets,
    fallbacks,
    warnings,
  };
}
