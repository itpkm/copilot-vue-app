# Copilot Vue App - AI 任务管理助手

一个基于 Vue 3 + AG-UI 的智能任务管理应用（范例），集成了 CopilotKit 风格的 AI 对话界面。

_注：CopilotKit官方显式声明支持VUE（坐等），本项目仅为了验证VUE原生定制支持AG-UI协议（自定义），请勿用于生产环境。_
![img.png](docs/img.png)
## 功能特性

- 🤖 **AI 对话助手**: 通过自然语言管理任务
- 📋 **任务管理**: 添加、更新、删除、查询、排序任务，支持停止执行中任务（右上角清空按钮旁边有停止按钮）
- 🎯 **智能理解**: AI 自动识别用户意图并执行相应操作
- 📊 **任务统计**: 实时展示任务完成情况

## 技术栈

### 前端
- Vue 3 + TypeScript
- Pinia (状态管理)
- Vue Router
- TailwindCSS
- AG-UI (CopilotKit 风格的 UI 协议)

### 后端
- Express.js
- OpenAI SDK (兼容 DeepSeek、通义千问等)

## 快速开始

### 1. 环境准备

```bash
# 安装依赖
pnpm install

# 配置后端环境变量
cp backend/.env.example backend/.env
# 编辑 backend/.env，填入你的 API Key
```

### 2. 配置 LLM API

支持 OpenAI 兼容的 API：

**DeepSeek (默认)**
```env
LLM_PROVIDER=deepseek
#API_KEY默认先读取系统环境变量，未配置再读取以下同名配置
DEEPSEEK_API_KEY=your-api-key
```

**通义千问**
```env
LLM_PROVIDER=qwen
QWEN_API_KEY=your-api-key
```

### 3. 启动开发服务器

```bash
# 同时启动前后端
pnpm dev

# 或分别启动
pnpm --filter backend dev    # 后端 http://localhost:3001
pnpm --filter frontend dev   # 前端 http://localhost:5173
```

### 4. 构建生产版本

```bash
pnpm build
```

## 项目结构

```
copilot-vue-app/
├── frontend/                   # Vue 3 前端
│   ├── src/
│   │   ├── ag-ui/              # AG-UI 协议实现
│   │   ├── components/         # Vue 组件
│   │   ├── stores/             # Pinia 状态管理
│   │   └── views/              # 页面视图
│   └── package.json
├── backend/                    # Express 后端
│   ├── src/
│   │   ├── index.ts            # 入口文件
│   │   └── copilot-runtime.ts  # AI 运行时
│   └── package.json
└── package.json             # Monorepo 配置
```

## 使用示例

打开应用后，可以通过自然语言与 AI 对话：

- "添加一个高优先级任务：准备季度报告"
- "把'学习 Vue'标记为已完成"
- "我有几个高优先级任务没完成？"
- "帮我分析任务完成情况"
- "帮我将第一个任务移动到最后"
- "删除已完成的任务"                 ---删除操作有确认步骤
- "下一周（25日）提醒我提交项目周报"    ---有歧义场景

## License

MIT
