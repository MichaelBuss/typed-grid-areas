<script lang="ts">
  import { checkedGrid } from "@typed-grid-areas/acceptance/definitions";
  import { createGridComponent } from "../lib/index.ts";

  const Card = createGridComponent(checkedGrid);

  let {
    icon = true,
    info = true,
    stray = false,
    ownGrid = false,
  }: {
    /** Renders the optional `icon` slot. */
    icon?: boolean;
    /** Renders the required `info` slot. */
    info?: boolean;
    /** Renders a `<span>` as a direct child of the grid. */
    stray?: boolean;
    /** Renders the grid as your own `<section>`, through a `child` snippet. */
    ownGrid?: boolean;
  } = $props();
</script>

{#snippet slots()}
  {#if icon}
    <Card.icon />
  {/if}
  {#if info}
    <Card.info />
  {/if}
  {#if stray}
    <span>stray</span>
  {/if}
{/snippet}

{#if ownGrid}
  <Card>
    {#snippet child({ props })}
      <section {...props}>{@render slots()}</section>
    {/snippet}
  </Card>
{:else}
  <Card>{@render slots()}</Card>
{/if}
