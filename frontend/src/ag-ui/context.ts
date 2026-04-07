import { reactive, readonly, type App } from "vue";
import type {
  AGUIState,
  ActionDefinition,
  ReadableContext,
  ChatMessage,
} from "./types";
import { v4 as uuidv4 } from "uuid";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Global Singleton State
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const state = reactive<AGUIState>({
  isLoading: false,
  isStreaming: false,
  error: null,
  threadId: uuidv4(),
  messages: [],
  actions: new Map<string, ActionDefinition>(),
  readables: new Map<string, ReadableContext>(),
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// State Operations
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export const agUIContext = {
  // Direct state access (mutable for internal use)
  state,

  // Register Action
  registerAction(action: ActionDefinition): () => void {
    state.actions.set(action.name, action);
    // Return unregister function
    return () => state.actions.delete(action.name);
  },

  // Register Readable
  registerReadable(readable: ReadableContext): () => void {
    state.readables.set(readable.id, readable);
    return () => state.readables.delete(readable.id);
  },

  // Update Readable value
  updateReadable(id: string, value: unknown): void {
    const existing = state.readables.get(id);
    if (existing) {
      existing.value = value;
    }
  },

  // Message operations
  addMessage(message: ChatMessage): void {
    state.messages.push(message);
  },

  updateMessage(id: string, updates: Partial<ChatMessage>): void {
    const index = state.messages.findIndex((m) => m.id === id);
    if (index !== -1 && state.messages[index]) {
      Object.assign(state.messages[index]!, updates);
    }
  },

  appendToMessage(id: string, delta: string): void {
    const message = state.messages.find(
      (m) => m.id === id && m.type === "text"
    );
    if (message && message.type === "text") {
      message.content += delta;
    }
  },

  clearMessages(): void {
    state.messages = [];
  },

  setLoading(val: boolean): void {
    state.isLoading = val;
  },

  setStreaming(val: boolean): void {
    state.isStreaming = val;
  },

  setError(err: string | null): void {
    state.error = err;
  },

  // Build context string for backend
  buildContextString(): string {
    const sections: string[] = [];

    state.readables.forEach((readable) => {
      sections.push(
        `[${readable.description}]\n${JSON.stringify(readable.value, null, 2)}`
      );
    });

    return sections.join("\n\n---\n\n");
  },

  // Build tools schema (OpenAI function calling format)
  buildToolsSchema(): Record<string, unknown>[] {
    return Array.from(state.actions.values()).map((action) => ({
      type: "function",
      function: {
        name: action.name,
        description: action.description,
        parameters: {
          type: "object",
          properties: Object.fromEntries(
            action.parameters.map((p) => [
              p.name,
              {
                type: p.type,
                description: p.description,
                ...(p.enum ? { enum: p.enum } : {}),
                ...(p.items ? { items: p.items } : {}),
              },
            ])
          ),
          required: action.parameters
            .filter((p) => p.required)
            .map((p) => p.name),
        },
      },
    }));
  },

  // Execute Action
  async executeAction(
    name: string,
    args: Record<string, unknown>
  ): Promise<string> {
    const action = state.actions.get(name);
    if (!action) throw new Error(`Action "${name}" not found`);
    return action.handler(args);
  },

  // Reset thread (new conversation)
  resetThread(): void {
    state.threadId = uuidv4();
    state.messages = [];
    state.error = null;
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Vue Plugin
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export const AGUIPlugin = {
  install(app: App) {
    app.provide("agUIContext", agUIContext);
    app.config.globalProperties.$agUI = agUIContext;
    console.log("[AG-UI] Plugin installed ✅");
  },
};