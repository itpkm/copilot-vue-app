import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { v4 as uuidv4 } from "uuid";

export type TaskStatus = "todo" | "in-progress" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: string;
  dueDate?: string;
  tags?: string[];
  order: number; // 排序权重，数值越小越靠前
}

export const useTaskStore = defineStore("task", () => {
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 状态
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  const tasks = ref<Task[]>([
    {
      id: "1",
      title: "学习 CopilotKit Vue 集成",
      description: "完成 AG-UI 协议封装和 Composables 开发",
      status: "in-progress",
      priority: "high",
      createdAt: new Date().toISOString(),
      dueDate: "2025-08-01",
      tags: ["学习", "开发"],
      order: 1,
    },
    {
      id: "2",
      title: "阅读 AG-UI 协议文档",
      description: "理解 SSE 事件系统和状态同步机制",
      status: "todo",
      priority: "medium",
      createdAt: new Date().toISOString(),
      tags: ["文档"],
      order: 2,
    },
    {
      id: "3",
      title: "搭建开发环境",
      status: "done",
      priority: "high",
      createdAt: new Date().toISOString(),
      order: 3,
    },
  ]);

  const filterStatus = ref<TaskStatus | "all">("all");

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 计算属性
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  const filteredTasks = computed(() => {
    if (filterStatus.value === "all") return tasks.value;
    return tasks.value.filter((t) => t.status === filterStatus.value);
  });

  const stats = computed(() => {
    const total = tasks.value.length;
    const done = tasks.value.filter((t) => t.status === "done").length;
    return {
      total,
      todo: tasks.value.filter((t) => t.status === "todo").length,
      inProgress: tasks.value.filter((t) => t.status === "in-progress").length,
      done,
      highPriority: tasks.value.filter(
        (t) => t.priority === "high" && t.status !== "done"
      ).length,
      completionRate: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  });

  const upcomingDeadlines = computed(() => {
    return tasks.value
      .filter((t) => {
        if (!t.dueDate || t.status === "done") return false;
        const days =
          (new Date(t.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
        return days >= 0 && days <= 7;
      })
      .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Actions
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  function addTask(data: Omit<Task, "id" | "createdAt" | "order">): Task {
    // 新任务插入到最前面，order 设为 0
    // 其他任务的 order +1
    tasks.value.forEach((t) => {
      t.order += 1;
    });
    
    const task: Task = {
      ...data,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      order: 1,
    };
    tasks.value.unshift(task);
    return task;
  }

  function updateStatus(id: string, status: TaskStatus): boolean {
    const task = tasks.value.find((t) => t.id === id);
    if (!task) return false;
    task.status = status;
    return true;
  }

  function updatePriority(id: string, priority: TaskPriority): boolean {
    const task = tasks.value.find((t) => t.id === id);
    if (!task) return false;
    task.priority = priority;
    return true;
  }

  function deleteTask(id: string): boolean {
    const idx = tasks.value.findIndex((t) => t.id === id);
    if (idx === -1) return false;
    tasks.value.splice(idx, 1);
    return true;
  }

  function findTask(id: string): Task | undefined {
    return tasks.value.find((t) => t.id === id);
  }

  function findTaskByTitle(title: string): Task | undefined {
    return tasks.value.find((t) =>
      t.title.toLowerCase().includes(title.toLowerCase())
    );
  }

  function setFilter(status: TaskStatus | "all") {
    filterStatus.value = status;
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 重排序方法
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  /**
   * 将任务从 fromPosition 移动到 toPosition
   * @param fromPosition 源位置（从1开始）
   * @param toPosition 目标位置（从1开始）
   * @returns 操作是否成功
   */
  function reorderTask(fromPosition: number, toPosition: number): boolean {
    const total = tasks.value.length;
    
    // 边界检查
    if (fromPosition < 1 || fromPosition > total) return false;
    if (toPosition < 1 || toPosition > total) return false;
    if (fromPosition === toPosition) return true; // 无需移动

    // 转换为 0-indexed
    const fromIdx = fromPosition - 1;
    const toIdx = toPosition - 1;

    // 取出要移动的任务
    const [taskToMove] = tasks.value.splice(fromIdx, 1);
    if (!taskToMove) return false;

    // 插入到新位置
    tasks.value.splice(toIdx, 0, taskToMove);

    // 重新计算所有任务的 order 值
    tasks.value.forEach((t, index) => {
      t.order = index + 1;
    });

    return true;
  }

  /**
   * 根据 taskId 和方向移动任务
   * @param taskId 任务ID
   * @param direction 移动方向：up(上移一位)、down(下移一位)、top(移到顶部)、bottom(移到底部)
   * @returns 操作是否成功
   */
  function moveTask(
    taskId: string,
    direction: "up" | "down" | "top" | "bottom"
  ): boolean {
    const task = tasks.value.find((t) => t.id === taskId);
    if (!task) return false;

    const currentIndex = tasks.value.findIndex((t) => t.id === taskId);
    const total = tasks.value.length;

    let targetPosition: number;

    switch (direction) {
      case "up":
        targetPosition = currentIndex; // 上移一位 = position - 1
        break;
      case "down":
        targetPosition = currentIndex + 2; // 下移一位 = position + 1
        break;
      case "top":
        targetPosition = 1;
        break;
      case "bottom":
        targetPosition = total;
        break;
      default:
        return false;
    }

    // 边界检查
    if (targetPosition < 1) targetPosition = 1;
    if (targetPosition > total) targetPosition = total;

    return reorderTask(currentIndex + 1, targetPosition);
  }

  return {
    tasks,
    filteredTasks,
    filterStatus,
    stats,
    upcomingDeadlines,
    addTask,
    updateStatus,
    updatePriority,
    deleteTask,
    findTask,
    findTaskByTitle,
    setFilter,
    reorderTask,
    moveTask,
  };
});