import { defineStore } from "pinia";
import { ref } from "vue";
import type { ChatMessage } from "@/ag-ui/types";

export const useCopilotStore = defineStore("copilot", () => {
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // State
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  const isSidebarOpen = ref(true);
  const isMinimized = ref(false);
  const activeAgent = ref<string>("default");
  const pendingPrompt = ref<string | null>(null);
  const pendingConfirmation = ref<{
    actionName: string;
    args: Record<string, unknown>;
    resolve: (confirmed: boolean) => void;
  } | null>(null);

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Actions
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  function toggleSidebar() {
    isSidebarOpen.value = !isSidebarOpen.value;
  }

  function setPendingPrompt(prompt: string | null) {
    pendingPrompt.value = prompt;
  }

  function openConfirmation(
    actionName: string,
    args: Record<string, unknown>
  ): Promise<boolean> {
    return new Promise((resolve) => {
      pendingConfirmation.value = { actionName, args, resolve };
    });
  }

  function resolveConfirmation(confirmed: boolean) {
    pendingConfirmation.value?.resolve(confirmed);
    pendingConfirmation.value = null;
  }

  return {
    isSidebarOpen,
    isMinimized,
    activeAgent,
    pendingPrompt,
    pendingConfirmation,
    toggleSidebar,
    setPendingPrompt,
    openConfirmation,
    resolveConfirmation,
  };
});