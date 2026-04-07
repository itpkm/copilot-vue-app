<template>
  <div class="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
    <StatItem label="总计" :value="stats.total" color="gray" />
    <StatItem label="待办" :value="stats.todo" color="gray" />
    <StatItem label="进行中" :value="stats.inProgress" color="blue" />
    <StatItem label="已完成" :value="stats.done" color="green" />
    <StatItem :label="`完成率 ${stats.completionRate}%`" color="purple">
      <template #value>
        <div class="relative w-12 h-12">
          <svg class="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e9d5ff" stroke-width="3" />
            <circle
              cx="18" cy="18" r="15.9" fill="none"
              stroke="#9333ea" stroke-width="3"
              stroke-dasharray="100"
              :stroke-dashoffset="100 - stats.completionRate"
              class="transition-all duration-700"
            />
          </svg>
          <span class="absolute inset-0 flex items-center justify-center text-xs font-bold text-purple-700">
            {{ stats.completionRate }}%
          </span>
        </div>
      </template>
    </StatItem>
  </div>
</template>
<script setup lang="ts">
import StatItem from "./StatItem.vue";

interface Stats {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
  completionRate: number;
}

defineProps<{ stats: Stats }>();
</script>