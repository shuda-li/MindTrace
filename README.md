# 心迹 MindTrace

> 三步输入，AI 情绪分析，温暖故事生成 —— 用心理学与 LLM 照亮内心的一角。

MindTrace 是一个 **心理学 AI 情绪疗愈 Web 应用**，让用户通过角色选择、天气隐喻和自由涂鸦三个非语言步骤表达情绪，然后由 DeepSeek 大模型生成一篇约 200 字的温暖中文故事。项目诞生于大语言模型课程，采用 React + FastAPI 全栈架构。

---

## 功能亮点

- **三步非语言表达** —— 选择代表当下状态的角色（8 种）→ 选择天气隐喻（8 种）→ 自由涂鸦 + 穿搭装扮，全程无需用文字描述情绪
- **四路由智能分发** —— 根据情绪效价 × 强度矩阵自动选择 crisis（危机安慰）/ gentle（温柔陪伴）/ explore（探索反思）/ positive（能量记录）四种故事模式
- **涂鸦笔迹分析** —— 从颜色心理学、笔触动态、空间分布、线条质量四个维度解析涂鸦中的情绪信号
- **穿搭心理分析** —— 5 类装扮（发型/上衣/下装/鞋子/配饰）+ 9 种主题色，映射自我状态
- **RAG 心理学知识库** —— 203 条中文心理学文档，TF-IDF + 余弦相似度检索，为故事注入专业视角
- **跨会话情绪记忆** —— 滚动窗口（最近 5 次）+ LLM 摘要 + 趋势分析，让每次陪伴都记得你
- **宠物养成系统** —— 每次记录生成一只情绪宠物，可喂食互动，能量条可视化
- **HITL 故事编辑** —— 用户可修改 AI 生成的故事，反馈数据持久化存储
- **Mock 降级** —— 无 API Key 时自动切换到本地模板故事，应用始终可用

---

## 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| **前端** | React 19 + Vite | SPA 单页应用，HMR 热更新 |
| **状态管理** | Zustand | 轻量全局状态（涂鸦/角色/天气/穿搭/结果） |
| **路由** | React Router v7 | 6 条路由，三步流程 + 结果 + 历史 |
| **后端** | FastAPI + Uvicorn | 异步 REST API，端口 8000 |
| **数据库** | SQLite + SQLAlchemy (async) | aiosqlite 驱动，WAL 模式，3 张表 |
| **LLM** | DeepSeek API (OpenAI 兼容) | `deepseek-chat` 模型，JSON 结构化输出 |
| **RAG** | 自研 TF-IDF + 余弦相似度 | 纯 Python，无 PyTorch/ONNX 依赖，毫秒级检索 |
| **向量存储** | ChromaDB（可选） | 仅作持久化备份，检索不依赖它 |
| **样式** | CSS Modules + CSS 变量 | 四套全屏动画背景（黎明/黄昏/晴天/星空） |

---

## 用户流程

```

  Welcome    ───▶  DrawStep    ───▶ Character   ───▶ Weather  ───▶  Result  
  欢迎页            涂鸦+穿搭          Step 选角色       Step            AI 故事  

```

1. **涂鸦 + 穿搭** — 在 Canvas 上自由绘画（笔迹颜色/速度/空间分布被记录），同时为虚拟角色穿搭装扮
2. **选择角色** — 8 种情绪角色（缩成球的刺猬、漂浮的水母、生气猫、冬眠熊……）
3. **选择天气** — 8 种天气隐喻（暴雨、沙尘暴、大雾、毛毛雨、多云、晴间多云、彩虹、晴天）
4. **AI 生成故事** — 后端融合以上所有信号 + RAG + Memory，调用 LLM 生成疗愈故事
5. **查看历史** — 时间线浏览过往记录，喂养宠物，删除记录

### 四种故事路由

| 路由 | 触发条件 | 安慰力度 | 风格 |
|------|----------|----------|------|
| **crisis** | 负面 + 高强度 (≥3) | high | 🆘 直接情感支撑，先接纳再留出口 |
| **gentle** | 负面 + 低/中强度 | medium | 🌿 细腻陪伴，暗示"会慢慢好起来" |
| **explore** | 中性情绪 | medium/low | 🔍 提问式叙事，引导自我发现 |
| **positive** | 积极情绪 | low | ✨ 记录美好，正向强化 |

---

## 启动说明

### 环境要求

- **Node.js** ≥ 18
- **Python** ≥ 3.9（ 团队用3.9.13运行的，另外3.14跑不通 ）
- **DeepSeek API Key**（可选，无 Key 时自动使用 Mock 模式）

---

### 首次启动

**1. 安装前端依赖**

```bash
cd MindTrace
npm install
```

**2. 配置后端环境**

```bash
cd backend

# 创建 Python 虚拟环境
python -m venv venv

# 激活虚拟环境 (Windows)
venv\Scripts\activate
# 或 macOS/Linux: source venv/bin/activate

# 安装 Python 依赖
pip install -r requirements.txt

# 配置环境变量（从模板复制）
cp .env.example .env
# 编辑 .env，填入你的 DEEPSEEK_API_KEY（可选，不填则使用 Mock 模式）
```

**3. 初始化数据库和知识库**

```bash
# 创建数据库表
python scripts/init_db.py

# （可选）导入心理学知识文档到 ChromaDB
python scripts/seed_rag.py
```

**4. 启动后端和前端**

打开两个终端：

```bash
# 终端 1 — 后端（端口 8000）
cd MindTrace/backend
venv\Scripts\python.exe main.py    # Windows
# source venv/bin/activate && python main.py   # macOS/Linux
```

```bash
# 终端 2 — 前端（端口 5173）
cd MindTrace
npm run dev
```

浏览器访问 `http://localhost:5173` 即可使用。

> Vite 端口被占用时会自动切换到 5174，注意终端输出。

---

### 后续启动

依赖安装和数据库初始化只需做一次，之后每次使用直接启动前后端即可：

```bash
# 终端 1 — 后端
cd MindTrace/backend
venv\Scripts\python.exe main.py
```

```bash
# 终端 2 — 前端
cd MindTrace
npm run dev
```

---

## API 文档

后端启动后，访问 `http://localhost:8000/docs` 查看 Swagger 自动生成的交互式 API 文档。

### 核心接口

| 方法 | 端点 | 说明 |
|------|------|------|
| `GET` | `/api/health` | 健康检查 |
| `POST` | `/api/analyze` | 提交三步输入（涂鸦+角色+天气+穿搭），返回情绪分析和故事 |
| `PUT` | `/api/story/{session_id}` | HITL：用户编辑故事后提交 |
| `GET` | `/api/history/{user_id}` | 获取用户历史记录 |
| `DELETE` | `/api/history/{user_id}/{record_id}` | 删除单条记录 |
| `POST` | `/api/history/{user_id}/clear-all` | 清空全部记录 |
| `POST` | `/api/feed` | 喂食宠物（能量系统） |
| `GET` | `/api/user/{user_id}` | 获取用户画像（趋势+记忆摘要） |

---

## 项目结构

```
MindTrace/
├── index.html                     # Vite 入口 HTML
├── package.json                   # 前端依赖
├── vite.config.js                 # Vite 配置
├── eslint.config.js               # ESLint 配置
│
├── public/                        # 静态资源
│   ├── favicon.svg
│   └── icons.svg
│
├── src/                           # 前端 React 源码
│   ├── main.jsx                   # React 入口
│   ├── App.jsx                    # 根组件
│   ├── router.jsx                 # 路由配置（6 条路由）
│   ├── api/
│   │   └── mindtrace.js           # API 调用层（含 USE_MOCK 开关）
│   ├── components/                # 通用组件
│   │   ├── DrawBackground.jsx     # 涂鸦页背景
│   │   ├── DressUp.jsx            # 穿搭装扮系统
│   │   ├── PetAvatar.jsx          # 宠物头像渲染
│   │   ├── WeatherScene.jsx       # 天气场景动画
│   │   ├── StepProgress.jsx       # 三步进度条
│   │   ├── WelcomeBackground.jsx  # 欢迎页背景（黎明）
│   │   ├── ExpressBackground.jsx  # 创作页背景（黄昏）
│   │   ├── HealingBackground.jsx  # 结果页背景（晴天）
│   │   └── HistoryBackground.jsx  # 历史页背景（星空）
│   ├── pages/                     # 页面组件
│   │   ├── Welcome.jsx
│   │   ├── DrawStep.jsx
│   │   ├── CharacterStep.jsx
│   │   ├── WeatherStep.jsx
│   │   ├── Result.jsx
│   │   └── History.jsx
│   ├── data/                      # 前端静态数据
│   │   ├── characters.js          # 8 种角色定义
│   │   └── weathers.js            # 8 种天气定义
│   ├── store/
│   │   └── useAppStore.js         # Zustand 全局状态
│   └── styles/
│       ├── global.css             # 全局样式
│       └── variables.css          # CSS 设计变量
│
└── backend/                       # 后端 Python 源码
    ├── main.py                    # FastAPI 入口 + CORS + 生命周期
    ├── config.py                  # 配置中心（.env 加载器）
    ├── .env.example               # 环境变量模板
    ├── requirements.txt           # Python 依赖
    ├── routers/                   # API 路由
    │   ├── analyze.py             # POST /api/analyze + PUT /api/story
    │   ├── history.py             # GET/DELETE 历史记录
    │   └── feed.py                # POST /api/feed 喂食
    ├── services/                  # 核心业务逻辑
    │   ├── llm_service.py         # DeepSeek API + 四路由 Prompt + Mock 降级
    │   ├── drawing_analysis.py    # 涂鸦 4 维分析 + 穿搭分析
    │   ├── rag_service.py         # TF-IDF 检索 + ChromaDB 备份
    │   └── memory_service.py      # 跨会话情绪记忆
    ├── database/                  # 数据库层
    │   ├── connection.py          # SQLAlchemy async engine
    │   └── schema.py              # 3 张表（users, sessions, user_memory）
    ├── models/
    │   └── schemas.py             # Pydantic 请求/响应模型
    ├── data/                      # 后端数据映射
    │   ├── character_map.py       # 8 角色情绪元数据
    │   └── weather_map.py         # 8 天气情绪元数据
    ├── scripts/                   # 工具脚本
    │   ├── init_db.py             # 初始化数据库表
    │   ├── seed_rag.py            # 导入 RAG 知识库到 ChromaDB
    │   └── rag_knowledge.json     # 203 条心理学知识文档
    └── chroma_db/                 # ChromaDB 持久化目录
```

---

## 涂鸦分析维度

涂鸦分析是本项目的核心创新点，从四个维度提取情绪特征：

| 维度 | 分析内容 | 示例解读 |
|------|----------|----------|
| **颜色心理** | Hex→HSL→12 类色相分类 | 深红 = 强烈情绪，蓝色 = 安静忧郁，黑色 = 沉重 |
| **笔触动态** | 速度均值/方差、加速度、相对速度 | 快速+不稳定 → 焦虑信号，可能升级为 crisis 路由 |
| **空间分布** | 覆盖率、重心坐标、九宫格象限 | 左下角 = 低落/疲惫，右上角 = 希望/憧憬 |
| **线条质量** | 转角锯齿度、反复涂画检测 | 同一区域 ≥3 次重叠 → 心结信号，锯齿度高 → 紧张 |

---

## 配置项

所有配置通过 `backend/.env` 管理：

```bash
DEEPSEEK_API_KEY=sk-your-apikey          # DeepSeek API 密钥
DEEPSEEK_BASE_URL=https://api.deepseek.com
DATABASE_URL=sqlite+aiosqlite:///./mindtrace.db
CHROMA_PERSIST_DIR=./chroma_db
EMBEDDING_MODEL=paraphrase-multilingual-MiniLM-L12-v2
HOST=0.0.0.0
PORT=8000
```

`config.py` 中的硬编码常量（可在代码中修改）：

| 常量 | 默认值 | 说明 |
|------|--------|------|
| `RAG_TOP_K` | 3 | RAG 检索返回条数 |
| `MEMORY_WINDOW` | 5 | 情绪记忆滚动窗口大小 |
| `LLM_MODEL` | `deepseek-chat` | LLM 模型 |
| `LLM_TEMPERATURE` | 0.7 | 生成温度 |
| `LLM_MAX_TOKENS` | 1024 | 最大输出 token |

---

## 已知限制

- **单用户模式** — `user_id` 目前硬编码为 `"demo-user"`，尚未实现多用户系统
- **ChromaDB 可选** — 检索核心使用 TF-IDF，ChromaDB 仅作备份，不装也能正常运行
- **Python 版本** — 依赖 ChromaDB 兼容性要求 Python 3.9，高版本可能需要调整
- **Mock 模式** — 前端 `src/api/mindtrace.js` 中 `USE_MOCK = false` 控制是否使用真实后端

---

## 团队

本项目为大语言模型课程小组项目，8 人协作完成，按任务书建议的角色分工如下：

| 角色 | 负责模块 |
|------|----------|
| **项目负责人** | 总体设计、进度管理、协调分工、终版材料汇总与提交 |
| **需求与产品设计** | 需求分析、用户画像、选题说明（300–500 字）、分组信息表 |
| **Prompt 工程** | Prompt 设计、3 轮迭代记录、四路由 Prompt 优化与集中管理 |
| **后端与模型接入** | FastAPI 路由、DeepSeek 调用、涂鸦画布/笔迹特征提取、喂食系统 |
| **RAG 或工具模块** | 知识库、TF-IDF 检索、ChromaDB、Memory 记忆系统、数据库设计 |
| **前端界面** | React 页面/组件/背景动画、路由、Zustand 状态管理 |
| **测试与评估** | 测试集构建、评估指标、幻觉与安全测试 |
| **文档与展示** | 项目报告撰写、PPT 制作与现场演示 |

（具体成员名单与贡献比例见分组信息表；角色可调整、可兼任。）

---

