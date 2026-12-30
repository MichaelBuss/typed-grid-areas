<script lang="ts">
  import { asideGrid, outerGrid, panelGrid } from "@typed-grid-areas/acceptance/definitions";
  import { createGridComponent } from "../lib/index.ts";

  const Outer = createGridComponent(outerGrid, {
    nest: { content: createGridComponent(panelGrid), aside: createGridComponent(asideGrid) },
  });
</script>

<Outer class="outer">
  <Outer.input class="input" />
  <Outer.content class="content">
    <Outer.content.title class="title" />
  </Outer.content>
  <Outer.aside class="aside">
    <Outer.aside.icon class="icon" />
    <Outer.aside.info class="info" />
  </Outer.aside>
</Outer>
