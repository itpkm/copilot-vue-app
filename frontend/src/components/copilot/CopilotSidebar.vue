<template>
  <!-- Overlay (mobile) -->
  <Transition name="fade">
    <div
      v-if="isOpen && isMobile"
      class="fixed inset-0 bg-black/40 z-40"
      @click="$emit('close')"
    />
  </Transition>
  <!-- Sidebar main -->
  <Transition name="slide">
    <aside
      v-if="isOpen"
      class="fixed right-0 top-0 h-full w-[570px] max-w-full bg-white shadow-2xl z-50 flex flex-col"
    >
      <header class="bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-4 shrink-0">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center text-xl">
            🤖
          </div>
          <div class="flex-1 min-w-0">
            <h2 class="text-white font-semibold truncate">
              {{ title || "AI 助手" }}
            </h2>
            <div class="flex items-center gap-1.5 mt-0.5">
              <span
                :class="[
                  'w-2 h-2 rounded-full',
                  isLoading ? 'bg-yellow-400 animate-pulse' : 'bg-green-400',
                ]"
              />
              <span class="text-blue-100 text-xs">
                {{ isLoading ? "思考中..." : "在线" }}
              </span>
            </div>
          </div>
          <!-- Action buttons -->
          <div class="flex items-center gap-1">
            <button
              v-if="isStreaming"
              @click="stopGeneration"
              class="text-white/80 hover:text-white text-xs bg-white/10 px-2 py-1 rounded-lg transition-colors"
            >
              ⏹ 停止
            </button>
            <button
              @click="clearMessages"
              class="text-white/60 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
              title="清空对话"
            >
              🗑️
            </button>
            <button
              @click="$emit('close')"
              class="text-white/60 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
      </header>

      <div
        ref="messagesContainer"
        class="flex-1 overflow-y-auto px-4 py-3 space-y-1 scroll-smooth"
      >
        <!-- Empty state / Welcome -->
        <div
          v-if="(messages?.length ?? 0) === 0"
          class="flex flex-col items-center justify-center h-full text-center py-12 px-4"
        >
          <div class="text-5xl mb-4 animate-bounce">🤖</div>
          <h3 class="text-lg font-semibold text-gray-700 mb-2">你好！</h3>
          <p class="text-gray-500 text-sm leading-relaxed">{{ initialMessage }}</p>
          <!-- Quick prompts -->
          <div class="mt-6 w-full space-y-2">
            <p class="text-xs text-gray-400 font-medium">💡 试试这些：</p>
            <button
              v-for="prompt in quickPrompts"
              :key="prompt"
              @click="handleSend(prompt)"
              class="w-full text-left text-sm bg-gray-50 hover:bg-blue-50 hover:text-blue-700 border border-gray-200 hover:border-blue-200 rounded-xl px-3 py-2.5 transition-all"
            >
              {{ prompt }}
            </button>
          </div>
        </div>
        <!-- Messages list -->
        <ChatMessage
          v-for="message in messages"
          :key="message.id"
          :message="message"
        />

        <!-- Loading indicator -->
        <div v-if="isLoading && !isStreaming" class="flex justify-start py-2">
          <div class="bg-gray-100 rounded-2xl rounded-tl-sm px-4 py-3">
            <span class="flex gap-1">
              <span v-for="i in 3" :key="i"
                class="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                :style="{ animationDelay: `${(i - 1) * 0.15}s` }"
              />
            </span>
          </div>
        </div>
        <!-- Error -->
        <div
          v-if="error"
          class="mx-2 my-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700"
        >
          <span class="font-medium">⚠️ 错误：</span>{{ error }}
          <button
            @click="clearError"
            class="ml-2 text-red-500 hover:text-red-700 underline"
          >
            关闭
          </button>
        </div>
        <!-- Scroll anchor -->
        <div ref="bottomAnchor" />
      </div>

      <footer class="border-t bg-gray-50 px-4 py-3 shrink-0">
        <div class="flex gap-2 items-end">
          <div class="flex-1 relative">
            <textarea
              ref="inputRef"
              v-model="inputText"
              @keydown.enter.exact.prevent="handleSend(inputText)"
              @keydown.shift.enter="() => {}"
              :placeholder="placeholder || '输入消息... (Enter 发送)'"
              :disabled="isLoading"
              rows="1"
              class="w-full resize-none bg-white border border-gray-300 rounded-xl px-3 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed max-h-32 overflow-y-auto"
              @input="autoResize"
            />
            <!-- Char count -->
            <span
              v-if="inputText.length > 0"
              class="absolute bottom-2 right-2 text-xs text-gray-300"
            >
              {{ inputText.length }}
            </span>
          </div>
          <!-- Send button -->
          <button
            @click="handleSend(inputText)"
            :disabled="!inputText.trim() || isLoading"
            :class="[
              'w-10 h-10 rounded-xl flex items-center justify-center transition-all shrink-0',
              inputText.trim() && !isLoading
                ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-md hover:shadow-lg'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed',
            ]"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
            </svg>
          </button>
        </div>
      </footer>
    </aside>
  </Transition>
</template>
<script setup lang="ts">
import {
  ref,
  watch,
  nextTick,
  computed,
} from "vue";
import { useCopilotChat } from "@/ag-ui/composables/useCopilotChat";
import { useCopilotStore } from "@/stores/copilot";
import ChatMessage from "./ChatMessage.vue";

const props = withDefaults(
  defineProps<{
    isOpen: boolean;
    instructions: string;
    title?: string;
    initialMessage?: string;
    placeholder?: string;
    quickPrompts?: string[];
  }>(),
  {
    title: "AI 助手",
    initialMessage: "有什么我可以帮助你的吗？",
    quickPrompts: () => [
      "分析我的任务情况",
      "添加一个高优先级任务",
      "给我效率建议",
    ],
  }
);

defineEmits<{ close: [] }>();

const inputText = ref("");
const inputRef = ref<HTMLTextAreaElement>();
const messagesContainer = ref<HTMLDivElement>();
const bottomAnchor = ref<HTMLDivElement>();
const isMobile = computed(() => window.innerWidth < 768);
const copilotStore = useCopilotStore();

const {
  messages,
  isLoading,
  isStreaming,
  error,
  sendMessage,
  stopGeneration,
  clearMessages,
} = useCopilotChat({
  instructions: props.instructions,
});

async function handleSend(text: string) {
  if (!text.trim() || isLoading.value) return;
  inputText.value = "";
  await nextTick();
  autoResize();
  await sendMessage(text.trim());
}

function clearError() {
  error.value = null;
}

function autoResize() {
  const el = inputRef.value;
  if (!el) return;
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight, 128) + "px";
}

watch(
  () => (messages?.value?.length ?? 0),
  () => {
    nextTick(() => {
      bottomAnchor.value?.scrollIntoView({ behavior: "smooth" });
    });
  }
);

watch(isStreaming, (streaming) => {
  if (streaming) {
    const scrollInterval = setInterval(() => {
      bottomAnchor.value?.scrollIntoView({ behavior: "smooth" });
    }, 200);
    setTimeout(() => clearInterval(scrollInterval), 30000);
  }
});

watch(
  () => props.isOpen,
  async (open) => {
    if (open) {
      nextTick(() => inputRef.value?.focus());
      // Handle pending prompt from example clicks
      if (copilotStore.pendingPrompt) {
        const prompt = copilotStore.pendingPrompt;
        copilotStore.setPendingPrompt(null);
        await nextTick();
        await handleSend(prompt);
      }
    }
  }
);
</script>
<style scoped>
.slide-enter-active,
.slide-leave-active {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.slide-enter-from,
.slide-leave-to {
  transform: translateX(100%);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>