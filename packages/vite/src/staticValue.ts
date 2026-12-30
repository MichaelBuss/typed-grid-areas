/**
 * Evaluates an expression of a module's AST at build time, when it is made
 * only of literals and constants declared at the top of the same module.
 */

/** A value a definition is made of. */
export type StaticValue =
  | string
  | number
  | boolean
  | null
  | ReadonlyArray<StaticValue>
  | { readonly [key: string]: StaticValue };

/** An AST node, as the parser gives it: ESTree with offsets. */
export type AstNode = { type: string; start: number; end: number; [key: string]: unknown };

export type Evaluated =
  | { ok: true; value: StaticValue }
  | {
      ok: false;
      /** Where evaluation stopped. */
      node: AstNode;
      /** Why, completing "… isn't static": "`areas` is imported". */
      reason: string;
    };

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isNode(value: unknown): value is AstNode {
  return (
    isRecord(value) &&
    typeof value.type === "string" &&
    typeof value.start === "number" &&
    typeof value.end === "number"
  );
}

/** What the module's top level declares, by name. */
export type Bindings = {
  /** `const` declarations' initial values. */
  constants: ReadonlyMap<string, AstNode>;
  /** Imported names. */
  imports: ReadonlySet<string>;
};

/** A node's child node under `key`, if it is one. */
function child(node: AstNode, key: string): AstNode | undefined {
  const value = node[key];
  return isNode(value) ? value : undefined;
}

function fail(node: AstNode, reason: string): Evaluated {
  return { ok: false, node, reason };
}

/** A property's key as text, when it is written as a name or a string. */
function propertyKey(property: AstNode): string | undefined {
  const key = child(property, "key");
  if (key === undefined) {
    return undefined;
  }
  if (property.computed !== true && key.type === "Identifier" && typeof key.name === "string") {
    return key.name;
  }
  return key.type === "Literal" && typeof key.value === "string" ? key.value : undefined;
}

/**
 * Evaluates `node`, resolving identifiers through `bindings`. `seen` guards
 * against a constant that refers to itself.
 */
export function evaluate(
  node: AstNode,
  bindings: Bindings,
  seen: ReadonlySet<string> = new Set(),
): Evaluated {
  switch (node.type) {
    case "Literal": {
      const value = node.value;
      if (
        typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean" ||
        value === null
      ) {
        return { ok: true, value };
      }
      return fail(node, "a literal of this kind isn't supported");
    }
    case "TemplateLiteral": {
      const expressions = node.expressions;
      const quasis = node.quasis;
      if (Array.isArray(expressions) && expressions.length === 0 && Array.isArray(quasis)) {
        const [quasi] = quasis;
        if (isRecord(quasi) && isRecord(quasi.value) && typeof quasi.value.cooked === "string") {
          return { ok: true, value: quasi.value.cooked };
        }
      }
      return fail(node, "a template literal with `${}` isn't static");
    }
    case "ParenthesizedExpression":
    case "TSAsExpression":
    case "TSSatisfiesExpression":
    case "TSNonNullExpression": {
      const expression = child(node, "expression");
      return expression === undefined
        ? fail(node, "this expression isn't supported")
        : evaluate(expression, bindings, seen);
    }
    case "ArrayExpression": {
      const values: Array<StaticValue> = [];
      for (const element of Array.isArray(node.elements) ? node.elements : []) {
        if (!isNode(element) || element.type === "SpreadElement") {
          return fail(isNode(element) ? element : node, "a spread or hole isn't static");
        }
        const result = evaluate(element, bindings, seen);
        if (!result.ok) {
          return result;
        }
        values.push(result.value);
      }
      return { ok: true, value: values };
    }
    case "ObjectExpression": {
      const value: Record<string, StaticValue> = {};
      for (const property of Array.isArray(node.properties) ? node.properties : []) {
        if (!isNode(property) || property.type !== "Property" || property.kind !== "init") {
          return fail(isNode(property) ? property : node, "a spread or accessor isn't static");
        }
        const key = propertyKey(property);
        const propertyValue = child(property, "value");
        if (key === undefined || propertyValue === undefined) {
          return fail(property, "a computed key isn't static");
        }
        const result = evaluate(propertyValue, bindings, seen);
        if (!result.ok) {
          return result;
        }
        value[key] = result.value;
      }
      return { ok: true, value };
    }
    case "Identifier": {
      const name = typeof node.name === "string" ? node.name : "";
      const init = bindings.constants.get(name);
      if (init === undefined || seen.has(name)) {
        const where = bindings.imports.has(name)
          ? "is imported from another module"
          : "isn't a constant declared in this file";
        return fail(node, `\`${name}\` ${where}`);
      }
      return evaluate(init, bindings, new Set([...seen, name]));
    }
    default:
      return fail(node, `a ${node.type} isn't static`);
  }
}
