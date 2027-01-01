/** @jsxImportSource preact */
/**
 * One Preact vnode per case of slot compilation: each renders a slot
 * (or a grid) the way an app writes it.
 */
import { createGridComponent } from "@typed-grid-areas/preact";
import type { ComponentChildren, VNode } from "preact";
import { defineLayout } from "typed-grid-areas";
import { contentGrid, Media } from "./grids.ts";

const Content = createGridComponent(contentGrid);
const Card = createGridComponent(
  defineLayout({
    areas: ["input?", "content", "tag?"],
    layouts: [{ template: "input content tag" }],
  }),
  { nest: { content: Content } },
);

const areas = globalThis.Array.of<"a" | "b">("a", "b");
/** A grid over a definition the plugin can't evaluate: it runs in the browser. */
const Runtime = createGridComponent(defineLayout({ areas, layouts: [{ template: "a b" }] }));

function Label({ children, ...props }: { children: ComponentChildren; class?: string }) {
  return <label {...props}>{children}</label>;
}

const props = { id: "spread", asChild: false };
const onClick = () => undefined;
const noClass: string | undefined = globalThis.String.name === "" ? "never" : undefined;

export const cases: Record<string, () => VNode> = {
  plain: () => (
    <Card.tag class="tag" id="t" aria-label="Tag">
      New
    </Card.tag>
  ),
  selfClosing: () => <Card.tag />,
  asChildFalse: () => <Card.tag asChild={false}>tag</Card.tag>,
  nested: () => <Card.content.icon style={{ padding: 4 }}>★</Card.content.icon>,
  importedGrid: () => <Media.caption>Caption</Media.caption>,
  asChildElement: () => (
    <Card.input asChild class="slot" style={{ padding: 16, margin: 1 }} title="slot">
      <label class="child" style={{ padding: 8 }} htmlFor="x">
        <input id="x" type="checkbox" />
      </label>
    </Card.input>
  ),
  asChildClassName: () => (
    <Card.input asChild class="slot" id="slot">
      <label className="child" lang="en">
        label
      </label>
    </Card.input>
  ),
  asChildSlotClassOnly: () => (
    <Card.input asChild class="slot">
      <span id="child">label</span>
    </Card.input>
  ),
  asChildSlotClassOrder: () => (
    <Card.input asChild class="slot" id="slot" title="t">
      <span id="child" lang="en">
        label
      </span>
    </Card.input>
  ),
  asChildSelfClosing: () => (
    <Card.input asChild id="slot">
      <img alt="" src="data:," />
    </Card.input>
  ),
  asChildUnsetClass: () => (
    <Card.input asChild>
      <span class={noClass}>unset</span>
    </Card.input>
  ),
  asChildChildClass: () => (
    <Card.input asChild id="slot">
      <span class={noClass} title="c">
        child
      </span>
    </Card.input>
  ),
  asChildSameProp: () => (
    <Card.input asChild title="slot" lang="en">
      <span lang="da" id="c">
        same
      </span>
    </Card.input>
  ),
  asChildHandlerOnSlotOnly: () => (
    <Card.input asChild onClick={onClick}>
      <span>handler</span>
    </Card.input>
  ),
  asChildHandlerClash: () => (
    <Card.input asChild onClick={onClick}>
      <span onClick={onClick}>handler</span>
    </Card.input>
  ),
  asChildComponent: () => (
    <Card.input asChild class="slot">
      <Label class="child">label</Label>
    </Card.input>
  ),
  asChildExpression: () => <Card.input asChild>{<label>label</label>}</Card.input>,
  spread: () => <Card.tag {...props}>spread</Card.tag>,
  dataAreaClash: () => <Card.tag data-area="mine">clash</Card.tag>,
  runtimeDefinition: () => <Runtime.a>a</Runtime.a>,
  root: () => (
    <Card>
      <Card.tag>tag</Card.tag>
    </Card>
  ),
  nestedRoot: () => (
    <Card.content>
      <Card.content.information>info</Card.content.information>
    </Card.content>
  ),
};
