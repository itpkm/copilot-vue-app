import { onMounted, onUnmounted } from "vue";
import { agUIContext } from "../context";
import type { ActionDefinition, ActionParameter } from "../types";

interface UseCopilotActionOptions {
  name: string;
  description: string;
  parameters: ActionParameter[];
  handler: (args: Record<string, unknown>) => Promise<string>;
  renderComponent?: string;
}

/**
 * Register an Action that can be called by AI Agent
 */
export function useCopilotAction({
  name,
  description,
  parameters,
  handler,
  renderComponent,
}: UseCopilotActionOptions): void {
  let unregister: (() => void) | null = null;

  onMounted(() => {
    unregister = agUIContext.registerAction({
      name,
      description,
      parameters,
      handler,
      renderComponent,
    });
    console.log(`[AG-UI] Action registered: ${name}`);
  });

  onUnmounted(() => {
    unregister?.();
    console.log(`[AG-UI] Action unregistered: ${name}`);
  });
}