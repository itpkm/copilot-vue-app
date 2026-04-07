<template>
  <div :class="['rounded-xl p-4 border text-center', colorClasses.bg, colorClasses.border]">
    <slot name="value">
      <div :class="['text-2xl font-bold', colorClasses.text]">{{ value }}</div>
    </slot>
    <div :class="['text-xs mt-1', colorClasses.label]">{{ label }}</div>
  </div>
</template>
<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  label: string;
  value?: number;
  color: "gray" | "blue" | "green" | "purple";
}>();

const colorClasses = computed(() => ({
  gray: {
    bg: "bg-gray-50",
    border: "border-gray-200",
    text: "text-gray-700",
    label: "text-gray-500",
  },
  blue: {
    bg: "bg-blue-50",
    border: "border-blue-100",
    text: "text-blue-600",
    label: "text-blue-500",
  },
  green: {
    bg: "bg-green-50",
    border: "border-green-100",
    text: "text-green-600",
    label: "text-green-500",
  },
  purple: {
    bg: "bg-purple-50",
    border: "border-purple-100",
    text: "text-purple-600",
    label: "text-purple-500",
  },
}[props.color]));
</script>