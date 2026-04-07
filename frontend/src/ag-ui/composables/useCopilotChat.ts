import { ref, onUnmounted } from "vue";
import { agUIContext } from "../context";
import { AGUIStreamHandler, createTextMessage, createToolCallMessage } from "../stream-handler";
import type { ChatMessage, TextMessage, ToolCallMessage } from "../types";
import { v4 as uuidv4 } from "uuid";

interface UseCopilotChatOptions {
  instructions: string;
  apiUrl?: string;
}

interface UseCopilotChatReturn {
  messages: ReturnType<typeof ref<ChatMessage[]>>;
  isLoading: ReturnType<typeof ref<boolean>>;
  isStreaming: ReturnType<typeof ref<boolean>>;
  error: ReturnType<typeof ref<string | null>>;
  sendMessage: (content: string) => Promise<void>;
  stopGeneration: () => void;
  clearMessages: () => void;
  appendMessage: (message: ChatMessage) => void;
}

/**
 * Vue Composable: CopilotKit Chat Core
 * Handles message sending, SSE stream receiving, tool call execution
 */
export function useCopilotChat({
  instructions,
  apiUrl,
}: UseCopilotChatOptions): UseCopilotChatReturn {
  const baseUrl =
    apiUrl ||
    `${import.meta.env.VITE_API_BASE_URL}/api/copilotkit`;

  const defaultModel = import.meta.env.VITE_COPILOT_MODEL || "deepseek-chat";

  console.log(`[AG-UI] Requesting: ${baseUrl}`);

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Local state
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  const messages = ref<ChatMessage[]>([]);
  const isLoading = ref(false);
  const isStreaming = ref(false);
  const error = ref<string | null>(null);

  // Current stream handler and AbortController
  const streamHandler = new AGUIStreamHandler();
  let abortController: AbortController | null = null;

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Helper functions
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  function addMessage(message: ChatMessage) {
    messages.value.push(message);
  }

  function updateMessage(id: string, updates: Partial<ChatMessage>) {
    const idx = messages.value.findIndex((m) => m.id === id);
    if (idx !== -1) {
      messages.value[idx] = { ...messages.value[idx], ...updates } as ChatMessage;
    }
  }

  function appendToMessage(id: string, delta: string) {
    const msg = messages.value.find((m) => m.id === id);
    if (msg?.type === "text") {
      (msg as TextMessage).content += delta;
    }
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Build request body for backend
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  function buildRequestBody(userContent: string) {
    const contextString = agUIContext.buildContextString();
    const toolsSchema = agUIContext.buildToolsSchema();

    const systemContent = [
      instructions,
      contextString
        ? `\n\n【Current Application Data Context】\n${contextString}`
        : "",
    ]
      .filter(Boolean)
      .join("");

    const historyMessages = messages.value
      .filter((m): m is TextMessage => m.type === "text")
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    return {
      threadId: agUIContext.state.threadId,
      messages: [
        { role: "system", content: systemContent },
        ...historyMessages,
        { role: "user", content: userContent },
      ],
      tools: toolsSchema,
      stream: true,
      model: defaultModel,
    };
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Core: Handle tool calls
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  async function handleToolCall(
    toolCallId: string,
    name: string,
    args: Record<string, unknown>
  ): Promise<string> {
    console.log(`[AG-UI] Executing action: ${name}`, args);

    try {
      const result = await agUIContext.executeAction(name, args);
      return result;
    } catch (err) {
      const errMsg = `Action "${name}" execution failed: ${err}`;
      console.error(errMsg);
      return errMsg;
    }
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Send message (main function)
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  async function sendMessage(content: string): Promise<void> {
    if (!content.trim() || isLoading.value) return;

    const userMessage = createTextMessage("user", content);
    addMessage(userMessage);

    isLoading.value = true;
    isStreaming.value = false;
    error.value = null;
    streamHandler.reset();

    abortController = new AbortController();

    let currentAssistantMessageId: string | null = null;
    const pendingToolCalls = new Map<string, { name: string; messageId: string }>();

    try {
      const response = await fetch(baseUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildRequestBody(content)),
        signal: abortController.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      isStreaming.value = true;

      await streamHandler.processStream(
        response,
        {
          onRunStarted: () => {
            console.log("[AG-UI] Run started");
          },

          onRunFinished: () => {
            isLoading.value = false;
            isStreaming.value = false;
            console.log("[AG-UI] Run finished");
          },

          onRunError: (errMsg) => {
            error.value = errMsg;
            isLoading.value = false;
            isStreaming.value = false;
          },

          onMessageStart: (messageId) => {
            currentAssistantMessageId = messageId;
            const msg = createTextMessage("assistant");
            msg.id = messageId;
            msg.isStreaming = true;
            addMessage(msg);
          },

          onMessageDelta: (messageId, delta) => {
            appendToMessage(messageId, delta);
          },

          onMessageEnd: (messageId) => {
            updateMessage(messageId, { isStreaming: false } as any);
            currentAssistantMessageId = null;
          },

          onToolCallStart: (toolCallId, name) => {
            const toolMsg = createToolCallMessage(name);
            toolMsg.id = toolCallId;
            toolMsg.status = "running";
            addMessage(toolMsg);
            pendingToolCalls.set(toolCallId, {
              name,
              messageId: toolCallId,
            });
          },

          onToolCallArgs: (_toolCallId, _delta) => {
            // args will be processed at END
          },

          onToolCallEnd: async (toolCallId) => {
            const toolCall = pendingToolCalls.get(toolCallId);
            if (!toolCall) {
              console.warn(`[AG-UI] Tool call not found in pending: ${toolCallId}`);
              return;
            }

            const args = streamHandler.getToolCallArgs(toolCallId);
            console.log(`[AG-UI] Tool call end: ${toolCall.name}`, { toolCallId, args });
            updateMessage(toolCallId, { args, status: "running" } as any);

            const result = await handleToolCall(toolCallId, toolCall.name, args);
            console.log(`[AG-UI] Tool call result:`, result);
            updateMessage(toolCallId, { status: "complete", result } as any);

            pendingToolCalls.delete(toolCallId);
          },
        },
        abortController.signal
      );
    } catch (err: unknown) {
      if ((err as Error).name === "AbortError") {
        console.log("[AG-UI] Stream aborted by user");
        isLoading.value = false;
        isStreaming.value = false;
      } else {
        error.value = String(err);
        isLoading.value = false;
        isStreaming.value = false;
        console.error("[AG-UI] Stream error:", err);
      }
    }
  }

  function stopGeneration() {
    abortController?.abort();
    isLoading.value = false;
    isStreaming.value = false;
  }

  function clearMessages() {
    messages.value = [];
    streamHandler.reset();
    agUIContext.resetThread();
  }

  function appendMessage(message: ChatMessage) {
    addMessage(message);
  }

  onUnmounted(() => {
    abortController?.abort();
  });

  return {
    messages,
    isLoading,
    isStreaming,
    error,
    sendMessage,
    stopGeneration,
    clearMessages,
    appendMessage,
  };
}