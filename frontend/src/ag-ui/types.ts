// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// AG-UI Protocol Event Types
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export const AGUIEventType = {
  // Text generation
  TEXT_MESSAGE_START: "TEXT_MESSAGE_START",
  TEXT_MESSAGE_CONTENT: "TEXT_MESSAGE_CONTENT",
  TEXT_MESSAGE_END: "TEXT_MESSAGE_END",

  // Tool calls
  TOOL_CALL_START: "TOOL_CALL_START",
  TOOL_CALL_ARGS: "TOOL_CALL_ARGS",
  TOOL_CALL_END: "TOOL_CALL_END",

  // Run status
  RUN_STARTED: "RUN_STARTED",
  RUN_FINISHED: "RUN_FINISHED",
  RUN_ERROR: "RUN_ERROR",

  // State sync
  STATE_SNAPSHOT: "STATE_SNAPSHOT",
  STATE_DELTA: "STATE_DELTA",

  // Message management
  MESSAGES_SNAPSHOT: "MESSAGES_SNAPSHOT",

  // Steps
  STEP_STARTED: "STEP_STARTED",
  STEP_FINISHED: "STEP_FINISHED",
} as const;

export type AGUIEventTypeValue = (typeof AGUIEventType)[keyof typeof AGUIEventType];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Message Types
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export type MessageRole = "user" | "assistant" | "system" | "tool";

export interface BaseMessage {
  id: string;
  role: MessageRole;
  createdAt: Date;
}

export interface TextMessage extends BaseMessage {
  type: "text";
  content: string;
  isStreaming?: boolean;
}

export interface ToolCallMessage extends BaseMessage {
  type: "tool_call";
  name: string;
  args: Record<string, unknown>;
  status: "pending" | "running" | "complete" | "error";
  result?: string;
}

export type ChatMessage = TextMessage | ToolCallMessage;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Action Parameter Types
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export interface ActionParameter {
  name: string;
  type: "string" | "number" | "boolean" | "object" | "array";
  description?: string;
  required?: boolean;
  enum?: string[];
  items?: { type: string };
}

export interface ActionDefinition {
  name: string;
  description: string;
  parameters: ActionParameter[];
  handler: (args: Record<string, unknown>) => Promise<string>;
  renderComponent?: string;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Readable Context Types
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export interface ReadableContext {
  id: string;
  description: string;
  value: unknown;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// AG-UI Global State
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export interface AGUIState {
  isLoading: boolean;
  isStreaming: boolean;
  error: string | null;
  threadId: string;
  messages: ChatMessage[];
  actions: Map<string, ActionDefinition>;
  readables: Map<string, ReadableContext>;
}