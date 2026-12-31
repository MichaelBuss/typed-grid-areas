<script module lang="ts">
  import { defineLayout } from "typed-grid-areas";

  const areas = ["photo", "caption?"] as const;

  export const photoGrid = defineLayout({ areas, layouts: [{ template: "photo / caption" }] });
</script>

<script lang="ts">
  import { defineLayout as define } from "typed-grid-areas";

  const inner = define({ areas: ["a", "b?"], layouts: [{ template: "a / b" }] });
  const shown = JSON.stringify([photoGrid, inner]);
</script>

<pre>{shown}</pre>
