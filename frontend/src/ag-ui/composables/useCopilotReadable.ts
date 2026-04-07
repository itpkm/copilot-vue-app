import { watch, onUnmounted, type Ref, type WatchSource } from "vue";
import { agUIContext } from "../context";
import { v4 as uuidv4 } from "uuid";

interface UseCopilotReadableOptions<T> {
  description: string;
  value: WatchSource<T>;
  transform?: (val: T) => unknown;
}

/**
 * Register readable data context for AG-UI
 * AI Agent can感知 these data and reference in conversation
 */
export function useCopilotReadable<T>({
  description,
  value,
  transform,
}: UseCopilotReadableOptions<T>): void {
  const id = uuidv4();

  const getVal = () => {
    const raw =
      typeof value === "function"
        ? (value as () => T)()
        : (value as Ref<T>).value;
    return transform ? transform(raw) : raw;
  };

  agUIContext.registerReadable({
    id,
    description,
    value: getVal(),
  });

  const stop = watch(
    value,
    (newVal) => {
      const processed = transform ? transform(newVal) : newVal;
      agUIContext.updateReadable(id, processed);
    },
    { deep: true, immediate: false }
  );

  onUnmounted(() => {
    stop();
    agUIContext.state.readables.delete(id);
  });
}