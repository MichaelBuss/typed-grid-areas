<script setup lang="ts">
import { defineLayout } from "typed-grid-areas";
import { areas } from "../imported/areas.ts";

const grid = defineLayout({ areas, layouts: [{ template: "a / b" }] });
</script>

<template>
  <pre>{{ grid }}</pre>
</template>
