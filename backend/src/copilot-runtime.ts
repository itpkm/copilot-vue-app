import OpenAI from "openai";
import type { Request, Response } from "express";

interface LLMConfig {
  apiKey: string;
  baseURL: string;
  model: string;
}

function getEnvVar(key: string): string | undefined {
  // Priority: system env > .env file
  return process.env[key];
}

function getLLMConfig(): LLMConfig {
  const provider = getEnvVar("LLM_PROVIDER") || "deepseek";

  switch (provider) {
    case "qwen":
      return {
        apiKey: getEnvVar("QWEN_API_KEY") || "",
        baseURL: getEnvVar("QWEN_BASE_URL") || "https://dashscope.aliyuncs.com/compatible-mode/v1",
        model: getEnvVar("QWEN_MODEL") || "qwen-plus",
      };
    case "deepseek":
    default:
      return {
        apiKey: getEnvVar("DEEPSEEK_API_KEY") || "",
        baseURL: getEnvVar("DEEPSEEK_BASE_URL") || "https://api.deepseek.com",
        model: getEnvVar("DEEPSEEK_MODEL") || "deepseek-chat",
      };
  }
}

export function createCopilotRuntimeHandler() {
  const config = getLLMConfig();
  const provider = process.env.LLM_PROVIDER || "deepseek";

  console.log(`[AG-UI] Using LLM Provider: ${provider}`);
  console.log(`[AG-UI] Model: ${config.model}`);
  console.log(`[AG-UI] Base URL: ${config.baseURL}`);

  // Create OpenAI-compatible client
  const openai = new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseURL,
  });

  // Return Express handler
  return async (req: Request, res: Response) => {
    try {
      const { messages, tools, stream, model } = req.body;

      console.log(`[AG-UI] Request received, stream: ${stream}, tools: ${tools?.length || 0}`);

      // Use provided model or default
      const modelToUse = model || config.model;

      if (stream) {
        // Streaming response
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("Connection", "keep-alive");

        // Send run started event
        res.write(`data: ${JSON.stringify({ type: "RUN_STARTED" })}\n\n`);

        const streamResponse = await openai.chat.completions.create({
          model: modelToUse,
          messages: messages,
          tools: tools?.length > 0 ? tools : undefined,
          stream: true,
        });

        let messageId = `msg_${Date.now()}`;
        let isFirstChunk = true;
        
        // Track tool calls across chunks
        const toolCallsMap = new Map<string, { name: string; args: string }>();

        for await (const chunk of streamResponse) {
          const delta = chunk.choices[0]?.delta;
          const finishReason = chunk.choices[0]?.finish_reason;

          // Handle text content
          if (delta?.content) {
            if (isFirstChunk) {
              res.write(`data: ${JSON.stringify({ type: "TEXT_MESSAGE_START", messageId })}\n\n`);
              isFirstChunk = false;
            }
            res.write(`data: ${JSON.stringify({ 
              type: "TEXT_MESSAGE_CONTENT", 
              messageId, 
              delta: delta.content 
            })}\n\n`);
          }

          // Handle tool calls - accumulate args
          if (delta?.tool_calls) {
            console.log(`[AG-UI] Tool calls delta received:`, JSON.stringify(delta.tool_calls));
            for (const toolCall of delta.tool_calls) {
              const id = toolCall.id;
              
              if (id) {
                // New tool call
                const initialArgs = toolCall.function?.arguments || "";
                toolCallsMap.set(id, { 
                  name: toolCall.function?.name || "", 
                  args: initialArgs 
                });
                console.log(`[AG-UI] TOOL_CALL_START: ${id}, name: ${toolCall.function?.name}`);
                res.write(`data: ${JSON.stringify({ 
                  type: "TOOL_CALL_START", 
                  toolCallId: id,
                  toolCallName: toolCall.function?.name
                })}\n\n`);
                
                // Send initial args if present
                if (initialArgs) {
                  console.log(`[AG-UI] TOOL_CALL_ARGS (initial): ${id}, args: ${initialArgs}`);
                  res.write(`data: ${JSON.stringify({ 
                    type: "TOOL_CALL_ARGS", 
                    toolCallId: id,
                    delta: initialArgs
                  })}\n\n`);
                }
              } else if (toolCall.function?.arguments) {
                // Continuing args for existing tool call
                // Find the last tool call without a matching id
                const lastId = Array.from(toolCallsMap.keys()).pop();
                if (lastId) {
                  const existing = toolCallsMap.get(lastId);
                  if (existing) {
                    existing.args += toolCall.function.arguments;
                  }
                  console.log(`[AG-UI] TOOL_CALL_ARGS (continuing): ${lastId}, args: ${toolCall.function.arguments}`);
                  res.write(`data: ${JSON.stringify({ 
                    type: "TOOL_CALL_ARGS", 
                    toolCallId: lastId,
                    delta: toolCall.function.arguments
                  })}\n\n`);
                }
              }
            }
          }

          // When chunk has finish_reason, send appropriate end events
          if (finishReason) {
            console.log(`[AG-UI] Finish reason: ${finishReason}`);
            
            // Send TEXT_MESSAGE_END if we had content
            if (!isFirstChunk) {
              res.write(`data: ${JSON.stringify({ type: "TEXT_MESSAGE_END", messageId })}\n\n`);
            }
            
            // Send TOOL_CALL_END for all accumulated tool calls
            if (finishReason === "tool_calls" || toolCallsMap.size > 0) {
              for (const [toolCallId, toolCall] of toolCallsMap) {
                console.log(`[AG-UI] Tool call completed: ${toolCall.name}(${toolCall.args})`);
                res.write(`data: ${JSON.stringify({ 
                  type: "TOOL_CALL_END", 
                  toolCallId: toolCallId
                })}\n\n`);
              }
            }
          }
        }

        // Send final events
        res.write(`data: ${JSON.stringify({ type: "RUN_FINISHED" })}\n\n`);
        res.write("data: [DONE]\n\n");
        res.end();
      } else {
        // Non-streaming response
        const response = await openai.chat.completions.create({
          model: modelToUse,
          messages: messages,
          tools: tools?.length > 0 ? tools : undefined,
          stream: false,
        });

        res.json(response);
      }
    } catch (error: unknown) {
      console.error("[AG-UI] Error:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      res.status(500).json({ error: errorMessage });
    }
  };
}