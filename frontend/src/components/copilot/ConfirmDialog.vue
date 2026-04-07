<template>
  <Transition name="dialog">
    <div
      v-if="copilotStore.pendingConfirmation"
      class="fixed inset-0 z-[100] flex items-center justify-center p-4"
    >
      <!-- Background overlay -->
      <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" />

      <!-- Dialog -->
      <div class="relative bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <!-- Icon -->
        <div class="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <span class="text-2xl">⚠️</span>
        </div>
        <!-- Title -->
        <h3 class="text-lg font-semibold text-gray-900 text-center mb-2">
          {{ dialogTitle }}
        </h3>
        <!-- Content -->
        <p class="text-gray-600 text-sm text-center mb-2">
          {{ dialogContent }}
        </p>
        <div
          v-if="copilotStore.pendingConfirmation.args.taskTitle"
          class="bg-gray-100 rounded-xl px-4 py-2 text-center text-sm font-medium text-gray-800 mb-4"
        >
          "{{ copilotStore.pendingConfirmation.args.taskTitle }}"
        </div>
        <p class="text-xs text-red-400 text-center mb-6">此操作不可撤销</p>
        <!-- Buttons -->
        <div class="flex gap-3">
          <button
            @click="copilotStore.resolveConfirmation(false)"
            class="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2.5 rounded-xl transition-colors"
          >
            取消
          </button>
          <button
            @click="copilotStore.resolveConfirmation(true)"
            class="flex-1 bg-red-600 hover:bg-red-700 text-white font-medium py-2.5 rounded-xl transition-colors"
          >
            确认删除
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>
<script setup lang="ts">
import { computed } from "vue";
import { useCopilotStore } from "@/stores/copilot";

const copilotStore = useCopilotStore();

const ACTION_DIALOGS: Record<string, { title: string; content: string }> = {
  deleteTask: {
    title: "确认删除任务？",
    content: "AI 助手请求删除以下任务：",
  },
};

const currentAction = computed(
  () => copilotStore.pendingConfirmation?.actionName ?? ""
);

const dialogTitle = computed(
  () => ACTION_DIALOGS[currentAction.value]?.title ?? "确认操作"
);

const dialogContent = computed(
  () => ACTION_DIALOGS[currentAction.value]?.content ?? "AI 助手请求执行此操作"
);
</script>
<style scoped>
.dialog-enter-active,
.dialog-leave-active {
  transition: opacity 0.2s ease;
}
.dialog-enter-from,
.dialog-leave-to {
  opacity: 0;
}
.dialog-enter-active .relative,
.dialog-leave-active .relative {
  transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.dialog-enter-from .relative {
  transform: scale(0.9) translateY(20px);
}
.dialog-leave-to .relative {
  transform: scale(0.95);
}
</style>