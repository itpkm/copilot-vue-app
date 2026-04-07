<template>
  <!-- 纯逻辑组件，不渲染任何 UI -->
</template>
<script setup lang="ts">
import { computed } from "vue";
import { useCopilotReadable } from "@/ag-ui/composables/useCopilotReadable";
import { useCopilotAction } from "@/ag-ui/composables/useCopilotAction";
import { useTaskStore } from "@/stores/task";
import { useCopilotStore } from "@/stores/copilot";

const taskStore = useTaskStore();
const copilotStore = useCopilotStore();

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 注册上下文数据
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
useCopilotReadable({
  description: "用户当前的完整任务列表，包含每个任务的位置编号、ID、标题、状态、优先级、截止日期。位置编号从1开始，可用于用户说'把第X个任务移到第Y个'时的定位。",
  value: computed(() => taskStore.tasks.map((t, index) => ({
    position: index + 1,
    id: t.id,
    title: t.title,
    status: t.status,
    priority: t.priority,
    dueDate: t.dueDate,
  }))),
});

useCopilotReadable({
  description: "任务统计摘要：总数、各状态数量、完成率、高优先级未完成数",
  value: computed(() => ({
    ...taskStore.stats,
    highPriorityTasks: taskStore.tasks
      .filter((t) => t.priority === "high" && t.status !== "done")
      .map((t) => ({ id: t.id, title: t.title, dueDate: t.dueDate })),
  })),
});

useCopilotReadable({
  description: "7天内即将到期的任务列表",
  value: computed(() => taskStore.upcomingDeadlines),
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 注册 Action：添加任务
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
useCopilotAction({
  name: "addTask",
  description:
    "添加一个新任务。当用户说'添加任务'、'创建任务'、'新建任务'、'帮我记一下'时调用。",
  parameters: [
    {
      name: "title",
      type: "string",
      description: "任务标题，简洁明了",
      required: true,
    },
    {
      name: "description",
      type: "string",
      description: "任务详细描述（可选）",
      required: false,
    },
    {
      name: "priority",
      type: "string",
      description: "优先级：low（低）、medium（中）、high（高）",
      enum: ["low", "medium", "high"],
      required: true,
    },
    {
      name: "dueDate",
      type: "string",
      description: "截止日期，格式 YYYY-MM-DD（可选）",
      required: false,
    },
    {
      name: "tags",
      type: "array",
      description: "标签列表（可选）",
      items: { type: "string" },
      required: false,
    },
  ],
  handler: async ({ title, description, priority, dueDate, tags }) => {
    const task = taskStore.addTask({
      title: String(title),
      description: description ? String(description) : undefined,
      priority: (priority as "low" | "medium" | "high") || "medium",
      status: "todo",
      dueDate: dueDate ? String(dueDate) : undefined,
      tags: Array.isArray(tags) ? tags.map(String) : undefined,
    });
    return JSON.stringify({
      success: true,
      message: `任务"${title}"已成功添加`,
      taskId: task.id,
    });
  },
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 注册 Action：更新任务状态
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
useCopilotAction({
  name: "updateTaskStatus",
  description:
    "更新任务的状态。当用户说'完成了XXX'、'开始做XXX'、'把XXX改为进行中'时调用。",
  parameters: [
    {
      name: "taskId",
      type: "string",
      description: "任务ID（如果知道的话）",
      required: false,
    },
    {
      name: "taskTitle",
      type: "string",
      description: "任务标题的关键词（用于模糊查找）",
      required: false,
    },
    {
      name: "newStatus",
      type: "string",
      description: "新状态：todo、in-progress、done",
      enum: ["todo", "in-progress", "done"],
      required: true,
    },
  ],
  handler: async ({ taskId, taskTitle, newStatus }) => {
    let task = taskId ? taskStore.findTask(String(taskId)) : undefined;

    // 如果没有 ID，通过标题模糊查找
    if (!task && taskTitle) {
      task = taskStore.findTaskByTitle(String(taskTitle));
    }

    if (!task) {
      return `未找到匹配的任务。已有任务：${taskStore.tasks.map((t) => `"${t.title}"(${t.id})`).join("、")}`;
    }

    const statusLabels = { todo: "待办", "in-progress": "进行中", done: "已完成" };
    taskStore.updateStatus(task.id, newStatus as "todo" | "in-progress" | "done");

    return `任务"${task.title}"状态已更新为"${statusLabels[newStatus as keyof typeof statusLabels]}"`;
  },
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 注册 Action：删除任务（带确认）
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
useCopilotAction({
  name: "deleteTask",
  description: "删除指定任务。执行前会请求用户确认。",
  parameters: [
    {
      name: "taskId",
      type: "string",
      description: "任务ID",
      required: false,
    },
    {
      name: "taskTitle",
      type: "string",
      description: "任务标题关键词",
      required: false,
    },
  ],
  handler: async ({ taskId, taskTitle }) => {
    let task = taskId ? taskStore.findTask(String(taskId)) : undefined;
    if (!task && taskTitle) {
      task = taskStore.findTaskByTitle(String(taskTitle));
    }
    if (!task) return `未找到任务：${taskTitle || taskId}`;

    // 调用全局确认弹窗
    const confirmed = await copilotStore.openConfirmation("deleteTask", {
      taskId: task.id,
      taskTitle: task.title,
    });

    if (!confirmed) return `用户已取消删除"${task.title}"`;

    taskStore.deleteTask(task.id);
    return `任务"${task.title}"已删除`;
  },
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 注册 Action：批量操作
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
useCopilotAction({
  name: "completeAllTasks",
  description: "将所有待办或进行中的任务标记为已完成",
  parameters: [
    {
      name: "statusFilter",
      type: "string",
      description: "要完成的任务类型：all（全部未完成）、todo（仅待办）、in-progress（仅进行中）",
      enum: ["all", "todo", "in-progress"],
      required: false,
    },
  ],
  handler: async ({ statusFilter = "all" }) => {
    const filter = String(statusFilter);
    const targets = taskStore.tasks.filter((t) => {
      if (t.status === "done") return false;
      if (filter === "todo") return t.status === "todo";
      if (filter === "in-progress") return t.status === "in-progress";
      return true; // all
    });

    targets.forEach((t) => taskStore.updateStatus(t.id, "done"));
    return `已将 ${targets.length} 个任务标记为完成`;
  },
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 注册 Action：重排序任务
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
useCopilotAction({
  name: "reorderTask",
  description:
    "调整任务在列表中的顺序位置。当用户说'把第X个任务移到第Y个'、'将任务排序'、'把XX排到第一个'、'帮我将第二个任务排到第一个去'时调用。",
  parameters: [
    {
      name: "fromPosition",
      type: "number",
      description: "任务当前的位置编号（从1开始计数，第1个任务为1）",
      required: true,
    },
    {
      name: "toPosition",
      type: "number",
      description: "任务要移动到的目标位置编号（从1开始计数）",
      required: true,
    },
  ],
  handler: async ({ fromPosition, toPosition }) => {
    const from = Number(fromPosition);
    const to = Number(toPosition);
    const total = taskStore.tasks.length;

    // 边界验证
    if (from < 1 || from > total) {
      return `位置无效：当前位置 ${from} 超出范围（1-${total}）`;
    }
    if (to < 1 || to > total) {
      return `位置无效：目标位置 ${to} 超出范围（1-${total}）`;
    }

    // 获取任务标题用于反馈
    const task = taskStore.tasks[from - 1];
    const taskTitle = task?.title || "未知任务";

    // 执行重排序
    const success = taskStore.reorderTask(from, to);

    if (success) {
      if (from === to) {
        return `任务"${taskTitle}"已在第${to}位置，无需移动`;
      }
      return `已将任务"${taskTitle}"从第${from}位置移动到第${to}位置`;
    } else {
      return `移动失败，请检查位置参数`;
    }
  },
});
</script>