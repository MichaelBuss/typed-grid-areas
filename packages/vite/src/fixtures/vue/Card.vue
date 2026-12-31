<script setup lang="ts">
import { defineLayout } from "typed-grid-areas";

const areas = ["title", "body?"] as const;

const grid = defineLayout({ areas, layouts: [{ template: "title / body" }] });
const shown = JSON.stringify(grid);
</script>

<template>
  <pre>{{ shown }}</pre>
</template>
