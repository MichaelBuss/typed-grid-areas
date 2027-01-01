/**
 * Finds, at build time, which names in a module are grid components made by
 * `createGridComponent` over a precompiled definition, and what their areas
 * and nested grids are. It follows constants and imports across modules; a
 * name it can't follow is not a grid component, as far as the plugin knows.
 */
import { defineLayout } from "typed-grid-areas";
import { definitionInput } from "./definitionInput.ts";
import { type AstNode, type Bindings, evaluate, isNode, isRecord } from "./staticValue.ts";

/** What the plugin knows about a grid component: its areas, and the grids nested into them. */
export type GridShape = {
  /** The JSX dialect of the adapter that made it. */
  flavor: SlotFlavor;
  areas: ReadonlySet<string>;
  nest: ReadonlyMap<string, GridShape>;
};

/** How an adapter's JSX differs: React's `className` and Radix `Slot`, Preact's `class` and `slotChild`. */
export type SlotFlavor = "react" | "preact";

/** The adapters whose slot components the plugin compiles, and their flavor. */
export const JSX_ADAPTERS: ReadonlyMap<string, SlotFlavor> = new Map<string, SlotFlavor>([
  ["@typed-grid-areas/react", "react"],
  ["@typed-grid-areas/preact", "preact"],
]);

/** A module the plugin read: its code, by the id it resolved to. */
export type LoadedModule = { id: string; code: string };

/** How the plugin reads the modules a module imports. */
export type ModuleHost = {
  /**
   * The module `source` imports from `importer`, or `undefined` where the
   * plugin shouldn't look (a dependency, a virtual module).
   */
  load: (source: string, importer: string) => Promise<LoadedModule | undefined>;
  /**
   * The name of the package `source` resolves into from `importer`: an
   * adapter's tests import it from its own source, not by its name.
   */
  packageOf: (source: string, importer: string) => Promise<string | undefined>;
};

/** A top-level import: the module and the name it exports. */
type Import = { source: string; imported: string };

/** What the top level of a module declares and exports. */
export type ModuleScope = {
  id: string;
  /** Top-level `const name = …` initial values. */
  constants: ReadonlyMap<string, AstNode>;
  /** Value imports, by local name. */
  imports: ReadonlyMap<string, Import>;
  /** `export { local as name }` and `export const name`: the local name, by exported name. */
  exports: ReadonlyMap<string, string>;
  /** `export { name } from "…"`, by exported name. */
  reexports: ReadonlyMap<string, Import>;
  /** `export * from "…"`. */
  starExports: ReadonlyArray<string>;
  /** How often each name is bound anywhere in the module; more than once means it is shadowed. */
  bindings: ReadonlyMap<string, number>;
};

export function nameOf(node: unknown): string | undefined {
  return isRecord(node) && typeof node.name === "string"
    ? node.name
    : isRecord(node) && typeof node.value === "string"
      ? node.value
      : undefined;
}

const nodes = (value: unknown): Array<AstNode> =>
  Array.isArray(value) ? value.filter(isNode) : isNode(value) ? [value] : [];

/** The names a binding pattern (`a`, `{ a, b: [c] }`, `a = 1`, `...a`) binds. */
function patternNames(pattern: unknown): Array<string> {
  if (!isNode(pattern)) {
    return [];
  }
  switch (pattern.type) {
    case "Identifier":
      return [nameOf(pattern) ?? ""];
    case "ObjectPattern":
      return nodes(pattern.properties).flatMap(property =>
        property.type === "RestElement"
          ? patternNames(property.argument)
          : patternNames(property.value),
      );
    case "ArrayPattern":
      return nodes(pattern.elements).flatMap(patternNames);
    case "AssignmentPattern":
      return patternNames(pattern.left);
    case "RestElement":
      return patternNames(pattern.argument);
    case "TSParameterProperty":
      return patternNames(pattern.parameter);
    default:
      return [];
  }
}

/** The names `node` itself binds, in whatever scope. */
function boundNames(node: AstNode): Array<string> {
  switch (node.type) {
    case "VariableDeclarator":
      return patternNames(node.id);
    case "FunctionDeclaration":
    case "FunctionExpression":
    case "ArrowFunctionExpression":
      return [...patternNames(node.id), ...nodes(node.params).flatMap(patternNames)];
    case "ClassDeclaration":
    case "ClassExpression":
    case "TSEnumDeclaration":
    case "TSModuleDeclaration":
    case "TSImportEqualsDeclaration":
      return patternNames(node.id);
    case "CatchClause":
      return patternNames(node.param);
    case "ImportSpecifier":
    case "ImportDefaultSpecifier":
    case "ImportNamespaceSpecifier":
      return patternNames(node.local);
    default:
      return [];
  }
}

/** Every node under `node`, depth first. */
export function* walk(node: AstNode): Generator<AstNode> {
  yield node;
  for (const [key, value] of Object.entries(node)) {
    if (key !== "type") {
      for (const child of nodes(value)) {
        yield* walk(child);
      }
    }
  }
}

const stringValue = (node: unknown) =>
  isRecord(node) && typeof node.value === "string" ? node.value : undefined;

/** The top level of `program`, the module `id`. */
export function moduleScope(program: AstNode, id: string): ModuleScope {
  const constants = new Map<string, AstNode>();
  const imports = new Map<string, Import>();
  const exports = new Map<string, string>();
  const reexports = new Map<string, Import>();
  const starExports: Array<string> = [];
  const bindings = new Map<string, number>();

  for (const node of walk(program)) {
    for (const name of boundNames(node)) {
      bindings.set(name, (bindings.get(name) ?? 0) + 1);
    }
  }

  for (const statement of nodes(program.body)) {
    const source = stringValue(statement.source);
    if (statement.type === "ImportDeclaration" && source !== undefined) {
      if (statement.importKind === "type") {
        continue;
      }
      for (const specifier of nodes(statement.specifiers)) {
        const local = nameOf(specifier.local);
        if (local === undefined || specifier.importKind === "type") {
          continue;
        }
        const imported =
          specifier.type === "ImportSpecifier"
            ? nameOf(specifier.imported)
            : specifier.type === "ImportDefaultSpecifier"
              ? "default"
              : undefined;
        if (imported !== undefined) {
          imports.set(local, { source, imported });
        }
      }
      continue;
    }
    if (statement.type === "ExportAllDeclaration" && source !== undefined) {
      if (statement.exported == null && statement.exportKind !== "type") {
        starExports.push(source);
      }
      continue;
    }
    if (statement.type === "ExportNamedDeclaration" && statement.exportKind !== "type") {
      for (const specifier of nodes(statement.specifiers)) {
        const local = nameOf(specifier.local);
        const exported = nameOf(specifier.exported);
        if (local === undefined || exported === undefined || specifier.exportKind === "type") {
          continue;
        }
        if (source === undefined) {
          exports.set(exported, local);
        } else {
          reexports.set(exported, { source, imported: local });
        }
      }
    }
    const declaration =
      statement.type === "ExportNamedDeclaration" && isNode(statement.declaration)
        ? statement.declaration
        : statement;
    if (declaration.type !== "VariableDeclaration" || declaration.kind !== "const") {
      continue;
    }
    for (const declarator of nodes(declaration.declarations)) {
      const name = isNode(declarator.id) && declarator.id.type === "Identifier";
      const local = nameOf(declarator.id);
      if (name && local !== undefined && isNode(declarator.init)) {
        constants.set(local, declarator.init);
        if (declaration !== statement) {
          exports.set(local, local);
        }
      }
    }
  }
  return { id, constants, imports, exports, reexports, starExports, bindings };
}

/** How many modules deep the plugin follows an import. */
const MAX_DEPTH = 8;

/** An expression, with the module it is written in. */
type Located = { scope: ModuleScope; node: AstNode };

/**
 * Resolves names to grid components across modules. `parse` turns a loaded
 * module into its scope; each module is read and parsed once per resolver.
 */
export function gridResolver(
  { load, packageOf }: ModuleHost,
  parse: (module: LoadedModule) => ModuleScope | undefined,
) {
  const modules = new Map<string, Promise<ModuleScope | undefined>>();

  const loadScope = (source: string, importer: string) => {
    const key = `${importer}\0${source}`;
    let scope = modules.get(key);
    if (scope === undefined) {
      scope = load(source, importer).then(loaded =>
        loaded === undefined ? undefined : parse(loaded),
      );
      modules.set(key, scope);
    }
    return scope;
  };

  /** What `name` is bound to in `scope`: a constant's value, or an import followed to its module. */
  async function follow(
    scope: ModuleScope,
    name: string,
    depth: number,
  ): Promise<Located | undefined> {
    if (depth > MAX_DEPTH || scope.bindings.get(name) !== 1) {
      return undefined;
    }
    const init = scope.constants.get(name);
    if (init !== undefined) {
      return { scope, node: init };
    }
    const imported = scope.imports.get(name);
    return imported === undefined ? undefined : exported(scope, imported, depth + 1);
  }

  /** What the module `source` (imported from `importer`) exports as `name`. */
  async function exported(
    importer: ModuleScope,
    { source, imported }: Import,
    depth: number,
  ): Promise<Located | undefined> {
    if (depth > MAX_DEPTH) {
      return undefined;
    }
    const scope = await loadScope(source, importer.id);
    if (scope === undefined) {
      return undefined;
    }
    const local = scope.exports.get(imported);
    if (local !== undefined) {
      return follow(scope, local, depth);
    }
    const reexport = scope.reexports.get(imported);
    if (reexport !== undefined) {
      return exported(scope, reexport, depth + 1);
    }
    if (imported === "default") {
      return undefined;
    }
    for (const star of scope.starExports) {
      const found = await exported(scope, { source: star, imported }, depth + 1);
      if (found !== undefined) {
        return found;
      }
    }
    return undefined;
  }

  /** The import a callee names, when it is an imported function. */
  const calleeImport = (scope: ModuleScope, callee: unknown) => {
    const name = isNode(callee) && callee.type === "Identifier" ? nameOf(callee) : undefined;
    return name === undefined || scope.bindings.get(name) !== 1
      ? undefined
      : scope.imports.get(name);
  };

  /** The areas of the precompiled definition `node` evaluates to. */
  async function definitionAreas(
    { scope, node }: Located,
    depth: number,
  ): Promise<Array<string> | undefined> {
    if (node.type === "Identifier") {
      const found = await follow(scope, nameOf(node) ?? "", depth);
      return found === undefined ? undefined : definitionAreas(found, depth + 1);
    }
    if (node.type !== "CallExpression") {
      return undefined;
    }
    const callee = calleeImport(scope, node.callee);
    const args = nodes(node.arguments);
    const [argument] = args;
    if (callee === undefined || argument === undefined || argument.type === "SpreadElement") {
      return undefined;
    }
    const bindings: Bindings = {
      constants: scope.constants,
      imports: new Set(scope.imports.keys()),
    };
    const evaluated = evaluate(argument, bindings);
    if (!evaluated.ok) {
      return undefined;
    }
    // A definition the plugin precompiled already, in the module it transforms.
    if (
      callee.source === "typed-grid-areas/adapter" &&
      callee.imported === "precompiledDefinition"
    ) {
      const areas = isRecord(evaluated.value) ? evaluated.value.areas : undefined;
      return Array.isArray(areas) && areas.every(area => typeof area === "string")
        ? areas.map(String)
        : undefined;
    }
    // One it will precompile, in a module it reads from disk.
    if (
      callee.source === "typed-grid-areas" &&
      callee.imported === "defineLayout" &&
      args.length === 1
    ) {
      const input = definitionInput(evaluated.value);
      try {
        return input === undefined ? undefined : [...defineLayout(input).areas];
      } catch {
        return undefined;
      }
    }
    return undefined;
  }

  /** The grid component `node` evaluates to, if the plugin can tell. */
  async function gridShape(
    { scope, node }: Located,
    depth: number,
  ): Promise<GridShape | undefined> {
    if (node.type === "Identifier") {
      const found = await follow(scope, nameOf(node) ?? "", depth);
      return found === undefined ? undefined : gridShape(found, depth + 1);
    }
    if (node.type !== "CallExpression") {
      return undefined;
    }
    const callee = calleeImport(scope, node.callee);
    const [definition, options, ...rest] = nodes(node.arguments);
    const flavor =
      callee === undefined
        ? undefined
        : JSX_ADAPTERS.get((await packageOf(callee.source, scope.id)) ?? "");
    if (
      callee === undefined ||
      callee.imported !== "createGridComponent" ||
      definition === undefined ||
      rest.length > 0 ||
      flavor === undefined
    ) {
      return undefined;
    }
    const areas = await definitionAreas({ scope, node: definition }, depth);
    if (areas === undefined) {
      return undefined;
    }
    const nest =
      options === undefined ? new Map() : await nestOption({ scope, node: options }, depth);
    if (nest === undefined || [...nest.keys()].some(area => !areas.includes(area))) {
      return undefined;
    }
    return { flavor, areas: new Set(areas), nest };
  }

  /** The `{ nest: { area: Grid } }` option, written as object literals. */
  async function nestOption(
    { scope, node }: Located,
    depth: number,
  ): Promise<Map<string, GridShape> | undefined> {
    const entries = objectEntries(node);
    if (entries === undefined) {
      return undefined;
    }
    const nest = new Map<string, GridShape>();
    for (const [key, value] of entries) {
      const inner = key === "nest" ? objectEntries(value) : undefined;
      if (inner === undefined) {
        return undefined;
      }
      for (const [area, component] of inner) {
        const shape = await gridShape({ scope, node: component }, depth + 1);
        if (shape === undefined) {
          return undefined;
        }
        nest.set(area, shape);
      }
    }
    return nest;
  }

  return {
    /** The grid component `name` is at the top of `scope`, if the plugin can tell. */
    grid: async (scope: ModuleScope, name: string): Promise<GridShape | undefined> => {
      const found = await follow(scope, name, 0);
      return found === undefined ? undefined : gridShape(found, 1);
    },
  };
}

/** An object literal's entries, when each is a plain `key: value` (or shorthand). */
function objectEntries(node: AstNode): Array<[string, AstNode]> | undefined {
  if (node.type !== "ObjectExpression") {
    return undefined;
  }
  const entries: Array<[string, AstNode]> = [];
  for (const property of nodes(node.properties)) {
    const key = property.computed === true ? undefined : nameOf(property.key);
    if (
      property.type !== "Property" ||
      property.kind !== "init" ||
      property.method === true ||
      key === undefined ||
      !isNode(property.value)
    ) {
      return undefined;
    }
    entries.push([key, property.value]);
  }
  return entries;
}
