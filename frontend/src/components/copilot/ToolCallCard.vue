<template>
  <div
    :class="[
      'rounded-xl border px-4 py-3 shadow-sm text-sm',
      statusClasses.wrapper,
    ]"
  >
    <!-- Header -->
    <div class="flex items-center gap-2 mb-2">
      <span class="text-base">{{ statusIcon }}</span>
      <span :class="['font-medium', statusClasses.title]">
        {{ actionLabel }}
      </span>
      <!-- Loading animation -->
      <span
        v-if="message.status === 'running'"
        class="ml-auto flex gap-1"
      >
        <span v-for="i in 3" :key="i"
          :class="['w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce']"
          :style="{ animationDelay: `${(i - 1) * 0.15}s` }"
        />
      </span>
    </div>
    <!-- Args display -->
    <div
      v-if="Object.keys(message.args).length > 0"
      class="bg-white/60 rounded-lg px-3 py-2 space-y-1"
    >
      <div
        v-for="(val, key) in message.args"
        :key="key"
        class="flex gap-2 text-xs"
      >
        <span class="text-gray-500 font-mono shrink-0">{{ key }}:</span>
        <span :class="statusClasses.argValue" class="font-medium">
          {{ formatArgValue(val) }}
        </span>
      </div>
    </div>
    <!-- Result -->
    <div
      v-if="message.result && message.status === 'complete'"
      class="mt-2 text-xs text-green-700 bg-green-50 rounded-lg px-3 py-2"
    >
      {{ message.result }}
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed } from "vue";
import type { ToolCallMessage } from "@/ag-ui/types";

const props = defineProps<{ message: ToolCallMessage }>();

const ACTION_LABELS: Record<string, string> = {
  addTask: "添加任务",
  updateTaskStatus: "更新任务状态",
  updateTaskPriority: "更新优先级",
  deleteTask: "删除任务",
  completeAllTasks: "批量完成任务",
};

const actionLabel = computed(
  () => ACTION_LABELS[props.message.name] || props.message.name
);

const statusIcon = computed(() => ({
  pending: "⏳",
  running: "⚡",
  complete: "✅",
  error: "❌",
}[props.message.status]));

const statusClasses = computed(() => ({
  pending: {
    wrapper: "bg-gray-50 border-gray-200",
    title: "text-gray-700",
    argValue: "text-gray-800",
  },
  running: {
    wrapper: "bg-blue-50 border-blue-200",
    title: "text-blue-700",
    argValue: "text-blue-800",
  },
  complete: {
    wrapper: "bg-green-50 border-green-200",
    title: "text-green-700",
    argValue: "text-green-800",
  },
  error: {
    wrapper: "bg-red-50 border-red-200",
    title: "text-red-700",
    argValue: "text-red-800",
  },
}[props.message.status]));

function formatArgValue(val: unknown): string {
  if (typeof val === "string") return val;
  if (typeof val === "boolean") return val ? "是" : "否";
  return JSON.stringify(val);
}
</script>