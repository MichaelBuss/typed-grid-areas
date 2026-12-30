<script lang="ts">
  import { Card } from "./cards.ts";

  let { count }: { count: number } = $props();
</script>

{#each { length: count }}
  <Card>
    <Card.content>
      <Card.content.information>Weekly digest</Card.content.information>
    </Card.content>
  </Card>
{/each}
