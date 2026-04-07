import { AGUIEventType } from "./types";
import type { ChatMessage, TextMessage, ToolCallMessage } from "./types";
import { v4 as uuidv4 } from "uuid";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SSE Event Handler Callback Interface
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export interface StreamCallbacks {
  onMessageStart?: (messageId: string) => void;
  onMessageDelta?: (messageId: string, delta: string) => void;
  onMessageEnd?: (messageId: string) => void;
  onToolCallStart?: (toolCallId: string, name: string) => void;
  onToolCallArgs?: (toolCallId: string, argsDelta: string) => void;
  onToolCallEnd?: (toolCallId: string, result?: string) => void;
  onRunStarted?: () => void;
  onRunFinished?: () => void;
  onRunError?: (error: string) => void;
  onStateSnapshot?: (snapshot: Record<string, unknown>) => void;
  onStateDelta?: (delta: unknown[]) => void;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Core: SSE Stream Handler
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export class AGUIStreamHandler {
  private buffer = "";
  private toolCallArgsBuffer = new Map<string, string>();

  async processStream(
    response: Response,
    callbacks: StreamCallbacks,
    signal?: AbortSignal
  ): Promise<void> {
    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) throw new Error("Response body is not readable");

    try {
      while (true) {
        if (signal?.aborted) {
          reader.cancel();
          break;
        }

        const { done, value } = await reader.read();
        if (done) break;

        this.buffer += decoder.decode(value, { stream: true });
        await this.flushBuffer(callbacks);
      }
    } catch (err) {
      if (!signal?.aborted) {
        callbacks.onRunError?.(String(err));
      }
    } finally {
      reader.releaseLock();
    }
  }

  private async flushBuffer(callbacks: StreamCallbacks): Promise<void> {
    const lines = this.buffer.split("\n");
    // Keep last potentially incomplete line
    this.buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith("data:")) continue;

      const data = trimmed.slice(5).trim();
      if (data === "[DONE]") {
        callbacks.onRunFinished?.();
        continue;
      }

      try {
        const event = JSON.parse(data);
        await this.dispatchEvent(event, callbacks);
      } catch {
        // Ignore invalid JSON (might be comment lines)
      }
    }
  }

  private async dispatchEvent(
    event: Record<string, unknown>,
    callbacks: StreamCallbacks
  ): Promise<void> {
    const type = event.type as string;

    switch (type) {
      case AGUIEventType.RUN_STARTED:
        callbacks.onRunStarted?.();
        break;

      case AGUIEventType.RUN_FINISHED:
        callbacks.onRunFinished?.();
        break;

      case AGUIEventType.RUN_ERROR:
        callbacks.onRunError?.(String(event.message || "Unknown error"));
        break;

      case AGUIEventType.TEXT_MESSAGE_START:
        callbacks.onMessageStart?.(event.messageId as string);
        break;

      case AGUIEventType.TEXT_MESSAGE_CONTENT:
        callbacks.onMessageDelta?.(
          event.messageId as string,
          event.delta as string
        );
        break;

      case AGUIEventType.TEXT_MESSAGE_END:
        callbacks.onMessageEnd?.(event.messageId as string);
        break;

      case AGUIEventType.TOOL_CALL_START:
        this.toolCallArgsBuffer.set(event.toolCallId as string, "");
        console.log(`[AG-UI Stream] TOOL_CALL_START: ${event.toolCallId}, name: ${event.toolCallName}`);
        callbacks.onToolCallStart?.(
          event.toolCallId as string,
          event.toolCallName as string
        );
        break;

      case AGUIEventType.TOOL_CALL_ARGS: {
        const id = event.toolCallId as string;
        const current = this.toolCallArgsBuffer.get(id) ?? "";
        const updated = current + (event.delta as string);
        this.toolCallArgsBuffer.set(id, updated);
        console.log(`[AG-UI Stream] TOOL_CALL_ARGS: ${id}, delta: ${event.delta}, accumulated: ${updated}`);
        callbacks.onToolCallArgs?.(id, event.delta as string);
        break;
      }

      case AGUIEventType.TOOL_CALL_END:
        console.log(`[AG-UI Stream] TOOL_CALL_END: ${event.toolCallId}`);
        callbacks.onToolCallEnd?.(event.toolCallId as string);
        break;

      case AGUIEventType.STATE_SNAPSHOT:
        callbacks.onStateSnapshot?.(
          event.snapshot as Record<string, unknown>
        );
        break;

      case AGUIEventType.STATE_DELTA:
        callbacks.onStateDelta?.(event.delta as unknown[]);
        break;

      case AGUIEventType.MESSAGES_SNAPSHOT:
        // Handle message snapshot (for reconnect)
        break;
    }
  }

  // Get complete tool call arguments
  getToolCallArgs(toolCallId: string): Record<string, unknown> {
    const raw = this.toolCallArgsBuffer.get(toolCallId) ?? "{}";
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }

  reset(): void {
    this.buffer = "";
    this.toolCallArgsBuffer.clear();
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Message Factory Functions
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export function createTextMessage(
  role: "user" | "assistant",
  content = ""
): TextMessage {
  return {
    id: uuidv4(),
    type: "text",
    role,
    content,
    isStreaming: false,
    createdAt: new Date(),
  };
}

export function createToolCallMessage(
  name: string,
  args: Record<string, unknown> = {}
): ToolCallMessage {
  return {
    id: uuidv4(),
    type: "tool_call",
    role: "assistant",
    name,
    args,
    status: "pending",
    createdAt: new Date(),
  };
}