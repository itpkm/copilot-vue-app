<template>
  <div class="min-h-screen bg-gray-50">
    <TaskCopilot />

    <nav
      :class="[
        'bg-white border-b sticky top-0 z-30 transition-all duration-300',
        copilotStore.isSidebarOpen ? 'mr-[570px]' : 'mr-0',
      ]"
    >
      <div class="max-w-3xl mx-auto px-4 py-5 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <span class="text-2xl">📋</span>
          <span class="text-3xl font-bold text-gray-900">Vue Copilot 任务管理</span>
        </div>
        <button
          @click="copilotStore.toggleSidebar()"
          :class="[
            'flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm transition-all',
            copilotStore.isSidebarOpen
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200',
          ]"
        >
          🤖
          <span>{{ copilotStore.isSidebarOpen ? "关闭助手" : "打开助手" }}</span>
        </button>
      </div>
    </nav>

    <main
      :class="[
        'transition-all duration-300 py-8',
        copilotStore.isSidebarOpen ? 'mr-[570px]' : 'mr-0',
      ]"
    >
      <div class="max-w-3xl mx-auto px-4">
        <div class="mb-8">
          <h1 class="text-3xl font-bold text-gray-900">我的任务</h1>
          <p class="text-gray-500 mt-1 text-sm">
            AI 助手已就绪，用自然语言管理你的任务
          </p>
        </div>
        <StatsBar :stats="taskStore.stats" />

        <div class="flex gap-2 mb-5 flex-wrap">
          <button
            v-for="filter in filters"
            :key="filter.value"
            @click="taskStore.setFilter(filter.value)"
            :class="[
              'px-4 py-1.5 rounded-full text-sm font-medium transition-all',
              taskStore.filterStatus === filter.value
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-gray-600 border hover:bg-gray-50',
            ]"
          >
            {{ filter.label }}
            <span v-if="filter.value !== 'all'" class="ml-1 text-xs opacity-70">
              ({{ filter.count }})
            </span>
          </button>
        </div>

        <div v-if="taskStore.filteredTasks.length === 0" class="text-center py-16">
          <div class="text-5xl mb-4">📭</div>
          <p class="text-gray-500 font-medium">暂无任务</p>
          <p class="text-sm text-gray-400 mt-1">
            试试对 AI 说 "帮我添加一个任务"
          </p>
        </div>
        <TransitionGroup
          v-else
          name="task-list"
          tag="div"
          class="grid gap-3"
        >
          <TaskCard
            v-for="task in taskStore.filteredTasks"
            :key="task.id"
            :task="task"
            @status-change="(id, status) => taskStore.updateStatus(id, status as TaskStatus)"
            @delete="taskStore.deleteTask"
          />
        </TransitionGroup>

        <div
          v-if="!copilotStore.isSidebarOpen"
          class="mt-8 bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-6 border border-blue-100"
        >
          <h3 class="font-semibold text-blue-800 mb-3">💡 你可以这样和 AI 对话：</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div
              v-for="prompt in examplePrompts"
              :key="prompt"
              class="bg-white rounded-xl px-3 py-2 text-sm text-gray-700 border border-blue-100 cursor-pointer hover:border-blue-300 transition-colors"
              @click="openSidebarWithPrompt(prompt)"
            >
              "{{ prompt }}"
            </div>
          </div>
        </div>
      </div>
    </main>

    <CopilotSidebar
      :is-open="copilotStore.isSidebarOpen"
      :instructions="copilotInstructions"
      title=" 任务管理助手"
      :initial-message="`你好！我是你的任务管理助手。\n\n我已了解你的 ${taskStore.stats.total} 个任务，其中 ${taskStore.stats.highPriority} 个高优先级任务待完成。\n\n有什么需要帮助的吗？`"
      :quick-prompts="quickPrompts"
      placeholder="输入消息，例如：帮我添加一个任务..."
      @close="copilotStore.isSidebarOpen = false"
    />

    <ConfirmDialog />
  </div>
</template>
<script setup lang="ts">
import { computed } from "vue";
import { useTaskStore, type TaskStatus } from "@/stores/task";
import { useCopilotStore } from "@/stores/copilot";

import TaskCopilot from "@/components/copilot/TaskCopilot.vue";
import CopilotSidebar from "@/components/copilot/CopilotSidebar.vue";
import ConfirmDialog from "@/components/copilot/ConfirmDialog.vue";
import TaskCard from "@/components/task/TaskCard.vue";
import StatsBar from "@/components/task/StatsBar.vue";

const taskStore = useTaskStore();
const copilotStore = useCopilotStore();

const filters = computed(() => [
  { value: "all" as const, label: "全部", count: taskStore.stats.total },
  { value: "todo" as const, label: "待办", count: taskStore.stats.todo },
  { value: "in-progress" as const, label: "进行中", count: taskStore.stats.inProgress },
  { value: "done" as const, label: "已完成", count: taskStore.stats.done },
]);

const quickPrompts = [
  "分析我的任务情况",
  "添加一个高优先级任务",
  "把进行中的任务都完成",
  "给我效率提升建议",
];

const examplePrompts = [
  "帮我添加一个高优先级任务：准备季度报告",
  "把'学习 CopilotKit Vue 集成'标记为已完成",
  "我有几个高优先级任务没完成？",
  "帮我分析任务完成情况",
];

const copilotInstructions = computed(() => {
  const now = new Date();
  const today = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
  
  return `你是用户的任务管理AI助手，名叫"小助"。

【当前日期】
今天是：${today}

【当前状态】
- 共 ${taskStore.stats.total} 个任务
- 待办 ${taskStore.stats.todo} 个，进行中 ${taskStore.stats.inProgress} 个，已完成 ${taskStore.stats.done} 个
- ${taskStore.stats.highPriority} 个高优先级任务待完成
- 完成率 ${taskStore.stats.completionRate}%

【可用能力】
1. addTask - 添加新任务（支持标题、描述、优先级、截止日期、标签）
2. updateTaskStatus - 更新任务状态（todo/in-progress/done）
3. deleteTask - 删除任务（会请求用户确认）
4. completeAllTasks - 批量完成任务

【执行规则 - 重要！】

**必须先确认再执行的情况：**
1. **日期矛盾**：用户提供的日期与实际不符
   - 示例：用户说"下周一（21日）"，但下周一实际是13日
   - 行为：告诉用户正确日期，询问是否使用正确日期
   - ⚠️ 不要假设用户是对的，必须验证！

2. **指令歧义**：无法确定具体参数
   - 示例："把那个任务完成" → 先问"是指哪个任务？"

3. **信息不完整**：缺少关键参数
   - 示例："添加一个任务" → 先问任务内容

**可以直接执行的情况：**
- 用户指令清晰明确，所有参数都已提供
- 日期表述准确无矛盾
- 示例："添加一个高优先级任务，截止日期是本周五（4月11日）"

**必须系统确认（自动弹窗）：**
- 删除任务（deleteTask）
- 批量操作（completeAllTasks）

【日期处理规范】
- 收到日期相关请求时，先计算验证
- 相对日期转换：
  - "今天" = ${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}
  - "明天"、"下周X"等需要计算具体日期
- 如果用户提供具体日期数字，必须验证是否匹配
- 发现矛盾时：指出矛盾 → 提供正确日期 → 询问用户选择

【回复规范】
- 始终用中文回复，语气友好自然
- 直接执行时：执行操作后简短确认结果
- 需要确认时：先发送确认消息，等待用户回复，不要调用工具
- 用户确认后，在下一轮对话中再执行操作
`;
});

function openSidebarWithPrompt(prompt: string) {
  copilotStore.setPendingPrompt(prompt);
  copilotStore.isSidebarOpen = true;
}
</script>
<style scoped>
.task-list-enter-active,
.task-list-leave-active {
  transition: all 0.3s ease;
}
.task-list-enter-from {
  opacity: 0;
  transform: translateY(-10px);
}
.task-list-leave-to {
  opacity: 0;
  transform: translateX(20px);
}
.task-list-move {
  transition: transform 0.3s ease;
}
</style>