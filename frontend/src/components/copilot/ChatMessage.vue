<template>
  <div :class="['flex gap-3 py-3', isUser ? 'justify-end' : 'justify-start']">
    <!-- AI avatar -->
    <div
      v-if="!isUser"
      class="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold shrink-0 shadow-sm"
    >
      AI
    </div>
    <!-- Message content -->
    <div :class="['max-w-[85%]', isUser ? 'items-end' : 'items-start', 'flex flex-col']">

      <!-- Text message -->
      <template v-if="message.type === 'text'">
        <div
          :class="[
            'rounded-2xl px-4 py-2.5 shadow-sm',
            isUser
              ? 'bg-blue-600 text-white rounded-tr-sm'
              : 'bg-white border border-gray-200 text-gray-800 rounded-tl-sm',
          ]"
        >
          <!-- Streaming cursor -->
          <span v-if="(message as TextMessage).isStreaming">
            {{ (message as TextMessage).content }}
            <span class="inline-block w-0.5 h-4 bg-current ml-0.5 animate-pulse" />
          </span>
          <!-- Static content -->
          <div
            v-else
            class="prose prose-sm max-w-none"
            :class="isUser ? 'prose-invert' : ''"
            v-html="renderMarkdown((message as TextMessage).content)"
          />
        </div>
      </template>
      <!-- Tool call message -->
      <template v-else-if="message.type === 'tool_call'">
        <ToolCallCard :message="(message as ToolCallMessage)" />
      </template>
      <!-- Timestamp -->
      <span class="text-xs text-gray-400 mt-1 px-1">
        {{ formatTime(message.createdAt) }}
      </span>
    </div>
    <!-- User avatar -->
    <div
      v-if="isUser"
      class="w-8 h-8 rounded-xl bg-gray-200 flex items-center justify-center text-sm shrink-0"
    >
      👤
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed } from "vue";
import type { ChatMessage, TextMessage, ToolCallMessage } from "@/ag-ui/types";
import ToolCallCard from "./ToolCallCard.vue";

const props = defineProps<{ message: ChatMessage }>();

const isUser = computed(() => props.message.role === "user");

function formatTime(date: Date): string {
  return new Date(date).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Simple Markdown rendering
function renderMarkdown(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/`(.*?)`/g, '<code class="bg-gray-100 px-1 rounded text-sm">$1</code>')
    .replace(/\n/g, "<br>");
}
</script>