<template>
  <div
    :class="[
      'bg-white rounded-xl border p-4 shadow-sm',
      'hover:shadow-md transition-all duration-200 group',
      task.status === 'done' ? 'opacity-60' : '',
    ]"
  >
    <!-- Header -->
    <div class="flex items-start justify-between mb-2">
      <h3
        :class="[
          'font-semibold text-gray-900 flex-1 mr-2',
          task.status === 'done' ? 'line-through text-gray-400' : '',
        ]"
      >
        {{ task.title }}
      </h3>
      <span :class="['text-xs px-2 py-0.5 rounded-full font-medium shrink-0', priorityClass]">
        {{ priorityLabel }}
      </span>
    </div>
    <!-- Description -->
    <p v-if="task.description" class="text-sm text-gray-500 mb-3 line-clamp-2">
      {{ task.description }}
    </p>
    <!-- Tags -->
    <div v-if="task.tags?.length" class="flex flex-wrap gap-1 mb-3">
      <span
        v-for="tag in task.tags"
        :key="tag"
        class="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full"
      >
        #{{ tag }}
      </span>
    </div>
    <!-- Due date -->
    <div v-if="task.dueDate" class="flex items-center gap-1 mb-3">
      <span class="text-xs" :class="isOverdue ? 'text-red-500' : 'text-gray-400'">
        {{ isOverdue ? '⚠️' : '📅' }} 截止：{{ task.dueDate }}
        {{ isOverdue ? '(已过期)' : '' }}
      </span>
    </div>
    <!-- Footer actions -->
    <div class="flex items-center justify-between">
      <!-- Status select -->
      <select
        :value="task.status"
        @change="(e) => $emit('statusChange', task.id, (e.target as HTMLSelectElement).value)"
        :class="['text-xs px-2 py-1 rounded-lg font-medium cursor-pointer border-0', statusClass]"
      >
        <option value="todo">📋 待办</option>
        <option value="in-progress">⚡ 进行中</option>
        <option value="done">✅ 已完成</option>
      </select>
      <!-- Delete button -->
      <button
        @click="$emit('delete', task.id)"
        class="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-500 transition-all text-xl leading-none"
        title="删除任务"
      >
        ×
      </button>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed } from "vue";
import type { Task, TaskStatus } from "@/stores/task";

const props = defineProps<{ task: Task }>();

defineEmits<{
  statusChange: [id: string, status: string];
  delete: [id: string];
}>();

const priorityClass = computed(() => ({
  high: "bg-red-100 text-red-700",
  medium: "bg-yellow-100 text-yellow-700",
  low: "bg-green-100 text-green-700",
}[props.task.priority]));

const priorityLabel = computed(() => ({
  high: "🔴 高",
  medium: "🟡 中",
  low: "🟢 低",
}[props.task.priority]));

const statusClass = computed(() => ({
  "todo": "bg-gray-100 text-gray-600",
  "in-progress": "bg-blue-100 text-blue-700",
  "done": "bg-green-100 text-green-700",
}[props.task.status]));

const isOverdue = computed(() => {
  if (!props.task.dueDate || props.task.status === "done") return false;
  return new Date(props.task.dueDate) < new Date();
});
</script>