/**
 * Slot compilation (#49): in React and Preact JSX, rewrites each slot element of a grid
 * component the plugin can resolve (`<Card.icon>`) into the element the slot
 * component renders (`<div data-area="icon">`), so no slot component runs.
 * The rewrite gives the same props, in the same order, as the runtime slot
 * (and, for `asChild`, as Radix `Slot`'s merge or Preact's `slotChild`), so
 * the framework renders the same DOM. Anything it can't tell statically stays a component.
 */
import MagicString, { type SourceMap } from "magic-string";
import { parseAst } from "vite";
import {
  type GridShape,
  gridResolver,
  type ModuleHost,
  type SlotFlavor,
  moduleScope,
  nameOf,
  walk,
} from "./gridComponents.ts";
import { type AstNode, isNode } from "./staticValue.ts";

/** Modules slot compilation reads: JSX. */
export const JSX_SOURCE = /\.[jt]sx$/;

/** A JSX element whose tag is a member expression (`<Card.icon`), cheap to look for. */
const MEMBER_TAG = /<[A-Za-z_$][\w$]*\.[A-Za-z_$]/;

function lang(id: string): "jsx" | "tsx" | "js" | "ts" {
  const extension = /\.([jt]sx?)$/.exec(id)?.[1];
  return extension === "jsx" || extension === "tsx" || extension === "ts" ? extension : "js";
}

/** Parses a module for `moduleScope`, or `undefined` when it isn't valid code. */
export function parseModule(code: string, id: string): AstNode | undefined {
  try {
    const program: unknown = parseAst(code, { lang: lang(id) }, id);
    return isNode(program) ? program : undefined;
  } catch {
    return undefined;
  }
}

const nodes = (value: unknown): Array<AstNode> =>
  Array.isArray(value) ? value.filter(isNode) : isNode(value) ? [value] : [];

/** A JSX tag name as a path: `Card.content.icon` is `["Card", "content", "icon"]`. */
function tagPath(name: unknown): Array<string> | undefined {
  if (!isNode(name)) {
    return undefined;
  }
  if (name.type === "JSXIdentifier") {
    const text = nameOf(name);
    return text === undefined ? undefined : [text];
  }
  if (name.type !== "JSXMemberExpression") {
    return undefined;
  }
  const object = tagPath(name.object);
  const property = nameOf(name.property);
  return object === undefined || property === undefined ? undefined : [...object, property];
}

/** The area a slot element fills, when its tag is a slot of a grid the plugin knows. */
function slotArea(shape: GridShape, members: Array<string>): string | undefined {
  let grid = shape;
  for (const [index, member] of members.entries()) {
    const nested = grid.nest.get(member);
    if (index === members.length - 1) {
      // A nested grid's root owns its size container and checks: not compiled.
      return grid.areas.has(member) && nested === undefined ? member : undefined;
    }
    if (nested === undefined) {
      return undefined;
    }
    grid = nested;
  }
  return undefined;
}

/** A JSX attribute, with the name it is written under. */
type Attribute = { node: AstNode; name: string; value: AstNode | undefined };

/** The attributes of an opening element, or `undefined` with a spread or a namespaced name. */
function attributesOf(opening: AstNode): Array<Attribute> | undefined {
  const attributes: Array<Attribute> = [];
  for (const node of nodes(opening.attributes)) {
    const name =
      isNode(node.name) && node.name.type === "JSXIdentifier" ? nameOf(node.name) : undefined;
    if (node.type !== "JSXAttribute" || name === undefined) {
      return undefined;
    }
    attributes.push({ node, name, value: isNode(node.value) ? node.value : undefined });
  }
  return attributes;
}

/** Whether an attribute's value holds JSX, which the rewrite would have to move. */
const holdsJsx = (attribute: Attribute) =>
  attribute.value !== undefined &&
  [...walk(attribute.value)].some(
    node => node.type === "JSXElement" || node.type === "JSXFragment",
  );

/** `asChild`'s value, when it is written as a literal; `undefined` when it isn't. */
function literalBoolean(value: AstNode | undefined): boolean | undefined {
  if (value === undefined) {
    return true;
  }
  const expression = value.type === "JSXExpressionContainer" ? value.expression : undefined;
  return isNode(expression) &&
    expression.type === "Literal" &&
    typeof expression.value === "boolean"
    ? expression.value
    : undefined;
}

/**
 * The only child that renders, when it is a literal intrinsic element
 * (`<label>`): JSX drops whitespace that spans lines, and comments.
 */
function onlyIntrinsicChild(element: AstNode): AstNode | undefined {
  const rendered = nodes(element.children).filter(child => {
    if (child.type === "JSXText") {
      const text = typeof child.value === "string" ? child.value : "";
      return !(text.trim() === "" && text.includes("\n"));
    }
    return !(
      child.type === "JSXExpressionContainer" &&
      isNode(child.expression) &&
      child.expression.type === "JSXEmptyExpression"
    );
  });
  const [child] = rendered;
  if (rendered.length !== 1 || child === undefined || child.type !== "JSXElement") {
    return undefined;
  }
  const opening = isNode(child.openingElement) ? child.openingElement : undefined;
  const tag = opening === undefined ? undefined : tagPath(opening.name);
  return tag?.length === 1 && /^[a-z]/.test(tag[0] ?? "") ? child : undefined;
}

const isHandler = (name: string) => /^on[A-Z]/.test(name);

/** The source text of an attribute. */
const textOf = (code: string, attribute: Attribute) =>
  code.slice(attribute.node.start, attribute.node.end);

/** An attribute's value as an expression, or `undefined` when it can't be one. */
function expressionOf(code: string, value: AstNode | undefined): string | undefined {
  if (value === undefined) {
    return "true";
  }
  if (value.type === "Literal") {
    return JSON.stringify(value.value);
  }
  const inner = value.type === "JSXExpressionContainer" ? value.expression : undefined;
  return isNode(inner) && inner.type !== "JSXEmptyExpression"
    ? `(${code.slice(inner.start, inner.end)})`
    : undefined;
}

/**
 * The props of the element `asChild` renders, in React: what Radix `Slot`'s
 * merge makes of the slot's props and the child's. `undefined` where the
 * merge is composed at runtime (refs, handlers) or can't be written out.
 */
function mergeReact(
  code: string,
  slotProps: Array<Attribute>,
  childProps: Array<Attribute>,
): Array<string> | undefined {
  const text = (attribute: Attribute) => textOf(code, attribute);
  const expression = (value: AstNode | undefined) => expressionOf(code, value);
  // `cloneElement` keeps the child's props where they are, with the merged
  // values, and appends the slot's other props.
  const merged: Array<string> = [];
  for (const childProp of childProps) {
    const slotProp = slotProps.find(attribute => attribute.name === childProp.name);
    if (slotProp === undefined) {
      // `Slot` joins the child's class list even alone: an unset one renders `class=""`.
      const value = childProp.value?.type === "Literal" ? undefined : expression(childProp.value);
      merged.push(
        childProp.name === "className" && value !== undefined
          ? `className={[${value}].filter(Boolean).join(" ")}`
          : text(childProp),
      );
      continue;
    }
    // Composed at runtime: leave these to `Slot`.
    if (childProp.name === "ref" || isHandler(childProp.name)) {
      return undefined;
    }
    if (childProp.name !== "className" && childProp.name !== "style") {
      merged.push(text(childProp));
      continue;
    }
    const slotLiteral = slotProp.value?.type === "Literal" ? slotProp.value.value : undefined;
    const childLiteral = childProp.value?.type === "Literal" ? childProp.value.value : undefined;
    if (
      childProp.name === "className" &&
      typeof slotLiteral === "string" &&
      typeof childLiteral === "string"
    ) {
      merged.push(
        `className=${JSON.stringify([slotLiteral, childLiteral].filter(Boolean).join(" "))}`,
      );
      continue;
    }
    const [slotValue, childValue] = [expression(slotProp.value), expression(childProp.value)];
    if (slotValue === undefined || childValue === undefined) {
      return undefined;
    }
    merged.push(
      childProp.name === "className"
        ? `className={[${slotValue}, ${childValue}].filter(Boolean).join(" ")}`
        : `style={{ ...${slotValue}, ...${childValue} }}`,
    );
  }
  const slotOnly = slotProps
    .filter(slotProp => !childProps.some(attribute => attribute.name === slotProp.name))
    .map(text);
  return [...merged, ...slotOnly];
}

const isClassName = (attribute: Attribute) =>
  attribute.name === "class" || attribute.name === "className";

/** A string literal's value, or `undefined` for any other attribute value. */
const stringOf = (attribute: Attribute) =>
  attribute.value?.type === "Literal" && typeof attribute.value.value === "string"
    ? attribute.value.value
    : undefined;

/** The inner expression of `style={{ … }}`, when it is an object literal. */
function styleObject(code: string, attribute: Attribute): string | undefined {
  const inner =
    attribute.value?.type === "JSXExpressionContainer" ? attribute.value.expression : undefined;
  return isNode(inner) && inner.type === "ObjectExpression"
    ? code.slice(inner.start, inner.end)
    : undefined;
}

/**
 * The props of the element `asChild` renders, in Preact: what `slotChild`
 * makes of the slot's props and the child's. `undefined` where the merge is
 * composed at runtime (refs, handlers) or can't be written out: a class list
 * joined from anything but string literals, a style that isn't an object
 * literal on both sides.
 */
function mergePreact(
  code: string,
  slotProps: Array<Attribute>,
  childProps: Array<Attribute>,
): Array<string> | undefined {
  const text = (attribute: Attribute) => textOf(code, attribute);
  // `slotChild` joins the class lists only when the slot has one; the
  // child's own props stay as they are otherwise.
  const slotClasses = slotProps.filter(isClassName);
  const classes = [
    ...[...slotClasses].sort((a, b) => a.name.localeCompare(b.name)),
    ...childProps.filter(isClassName).sort((a, b) => a.name.localeCompare(b.name)),
  ];
  const joinClasses = slotClasses.length > 0;
  if (joinClasses && classes.some(attribute => stringOf(attribute) === undefined)) {
    return undefined;
  }
  const joined = classes
    .map(stringOf)
    .filter(value => value !== undefined && value !== "")
    .join(" ");
  const childHasClassName = childProps.some(attribute => attribute.name === "className");
  const childHasClass = childProps.some(attribute => attribute.name === "class");

  const merged: Array<string> = [];
  for (const childProp of childProps) {
    if (joinClasses && isClassName(childProp)) {
      merged.push(joined === "" ? text(childProp) : `${childProp.name}=${JSON.stringify(joined)}`);
      continue;
    }
    const slotProp = slotProps.find(attribute => attribute.name === childProp.name);
    if (slotProp === undefined) {
      merged.push(text(childProp));
    } else if (childProp.name === "ref" || isHandler(childProp.name)) {
      // Composed at runtime: leave these to `slotChild`.
      return undefined;
    } else if (childProp.name === "style") {
      const [slotStyle, childStyle] = [styleObject(code, slotProp), styleObject(code, childProp)];
      if (slotStyle === undefined || childStyle === undefined) {
        return undefined;
      }
      merged.push(`style={{ ...${slotStyle}, ...${childStyle} }}`);
    } else {
      merged.push(text(childProp));
    }
  }
  const slotOnly = slotProps
    .filter(
      slotProp =>
        !isClassName(slotProp) && !childProps.some(attribute => attribute.name === slotProp.name),
    )
    .map(text);
  // A class the child has no attribute for is set as `class`, after the rest.
  const added =
    joinClasses && joined !== "" && !childHasClass && !childHasClassName
      ? [`class=${JSON.stringify(joined)}`]
      : [];
  return [...merged, ...slotOnly, ...added];
}

/**
 * Rewrites one slot element into the element its slot component renders.
 * Returns whether it did: an element it can't match exactly stays as is.
 */
function compileSlot(
  code: string,
  output: MagicString,
  element: AstNode,
  area: string,
  flavor: SlotFlavor,
): boolean {
  const opening = isNode(element.openingElement) ? element.openingElement : undefined;
  const attributes = opening === undefined ? undefined : attributesOf(opening);
  if (opening === undefined || attributes === undefined || !isNode(opening.name)) {
    return false;
  }
  const asChildAttribute = attributes.find(attribute => attribute.name === "asChild");
  const asChild = asChildAttribute === undefined ? false : literalBoolean(asChildAttribute.value);
  const slotProps = attributes.filter(attribute => attribute !== asChildAttribute);
  // The slot sets `data-area` last, over any of the props', at that prop's place.
  if (asChild === undefined || slotProps.some(attribute => attribute.name === "data-area")) {
    return false;
  }
  const dataArea = ` data-area="${area}"`;

  if (!asChild) {
    const closing = isNode(element.closingElement) ? element.closingElement : undefined;
    output.overwrite(opening.name.start, opening.name.end, "div");
    if (closing !== undefined && isNode(closing.name)) {
      output.overwrite(closing.name.start, closing.name.end, "div");
    }
    if (asChildAttribute !== undefined) {
      const index = attributes.indexOf(asChildAttribute);
      const before = attributes[index - 1]?.node.end ?? opening.name.end;
      output.remove(before, asChildAttribute.node.end);
    }
    output.appendLeft(slotProps.at(-1)?.node.end ?? opening.name.end, dataArea);
    return true;
  }

  // `asChild`: Radix `Slot` merges the slot's props onto its single child element.
  const child = onlyIntrinsicChild(element);
  const childOpening =
    child !== undefined && isNode(child.openingElement) ? child.openingElement : undefined;
  const childProps = childOpening === undefined ? undefined : attributesOf(childOpening);
  if (
    child === undefined ||
    childOpening === undefined ||
    childProps === undefined ||
    !isNode(childOpening.name) ||
    [...slotProps, ...childProps].some(holdsJsx) ||
    slotProps.some(attribute => attribute.name === "children") ||
    childProps.some(attribute => attribute.name === "data-area" || attribute.name === "key")
  ) {
    return false;
  }
  const merged =
    flavor === "react"
      ? mergeReact(code, slotProps, childProps)
      : mergePreact(code, slotProps, childProps);
  if (merged === undefined) {
    return false;
  }
  const tag = code.slice(childOpening.name.start, childOpening.name.end);
  const props = merged.map(prop => ` ${prop}`).join("") + dataArea;
  output.overwrite(
    element.start,
    childOpening.end,
    `<${tag}${props}${childOpening.selfClosing === true ? " />" : ">"}`,
  );
  if (child.end < element.end) {
    output.remove(child.end, element.end);
  }
  return true;
}

/**
 * Compiles the slot elements of `code`, the module `id`. `host` reads the
 * modules it imports grid components and definitions from. Returns
 * `undefined` when no slot compiled.
 */
export async function compileSlots(
  code: string,
  id: string,
  host: ModuleHost,
): Promise<{ code: string; map: SourceMap } | undefined> {
  if (!MEMBER_TAG.test(code)) {
    return undefined;
  }
  const program = parseModule(code, id);
  if (program === undefined) {
    return undefined;
  }
  const scope = moduleScope(program, id);
  const resolver = gridResolver(host, ({ code: loaded, id: loadedId }) => {
    const parsed = parseModule(loaded, loadedId);
    return parsed === undefined ? undefined : moduleScope(parsed, loadedId);
  });
  const grids = new Map<string, Promise<GridShape | undefined>>();
  const output = new MagicString(code);
  let compiled = 0;

  for (const node of walk(program)) {
    const opening =
      node.type === "JSXElement" && isNode(node.openingElement) ? node.openingElement : undefined;
    const [root, ...members] = (opening === undefined ? undefined : tagPath(opening.name)) ?? [];
    if (root === undefined || members.length === 0) {
      continue;
    }
    let grid = grids.get(root);
    if (grid === undefined) {
      grid = resolver.grid(scope, root);
      grids.set(root, grid);
    }
    const shape = await grid;
    const area = shape === undefined ? undefined : slotArea(shape, members);
    if (
      shape !== undefined &&
      area !== undefined &&
      compileSlot(code, output, node, area, shape.flavor)
    ) {
      compiled++;
    }
  }

  return compiled === 0
    ? undefined
    : {
        code: output.toString(),
        map: output.generateMap({ source: id, includeContent: true, hires: true }),
      };
}
