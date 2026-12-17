# 白雲 Bot 控制台

[yanyun-code-bot](../yanyun-code-bot) 的管理后台。成员、公告、活动、投票、兑换码、AI 人设与记忆、bot 的频道 / 身份组设置，都可以在这里查看和修改，也可以让 bot「立即执行」某件事。

**技术栈**：Next.js 15（App Router、Server Actions）· TypeScript · Tailwind CSS v4 · shadcn/ui · Supabase（Postgres + Auth + Realtime）· zod

## 架构

```
┌──────────────┐  写配置 / 建任务   ┌──────────────────┐  Realtime + 轮询兜底  ┌─────────────┐
│ 后台          │ ─────────────────▶ │ Supabase         │ ◀──────────────────── │ bot         │
│ (本仓库)      │ ◀───────────────── │ bot_settings     │ ──── 读配置（缓存）──▶ │ (discord.js)│
└──────────────┘  读状态 / 结果      │ bot_jobs         │ ◀── 写结果 / 心跳 ──── └─────────────┘
                                    │ bot_heartbeat    │
                                    └──────────────────┘
```

- **后台不持有 Discord token**，也不需要开放 bot 的端口，两边只通过数据库通信。
- **`bot_settings`**：原本写死在 bot 代码里的频道 / 身份组 ID、/ask 频道白名单、AI 提示词等。
  `value = null` 表示跟随 bot 代码里的默认值（bot 启动时登记到 `default_value`）。改了之后 bot 通过 Realtime 立即生效。
- **`bot_jobs`**：后台让 bot 做的事（同步、立即发公告、发布 / 重发活动、发起投票、抓兑换码、发生日祝福……）。
  bot 用 `claim_bot_job()` 原子领取，保证同一任务只执行一次；bot 离线时任务排队，上线后自动执行。
- **`bot_heartbeat`**：bot 每 30 秒写一次，顶栏和仪表盘据此显示在线状态。

## 权限

后台账号的角色存在 `admin_users` 表，由数据库的 RLS 强制执行（不仅是界面上隐藏按钮）：

| 角色 | 能做什么 |
| --- | --- |
| 只读 viewer | 查看所有页面 |
| 编辑 editor | 增删改内容、让 bot 执行任务 |
| 管理员 admin | 另外可以改 Bot 设置、语音开关，管理账号 |
| 所有者 owner | 全部权限，包括授予 / 移除所有者 |

不在 `admin_users` 里的 Supabase 账号登录后只会看到「没有权限」。每次修改都会写进 `audit_logs`（「审计日志」页）。

## 快速开始

### 1. 安装依赖

需要 **Node.js 20.9+**（Tailwind v4 的要求，部署用 Node 22）。

```bash
npm install
```

### 2. 执行数据库迁移

在 Supabase 的 **SQL Editor** 里**按顺序**执行 `supabase/migrations/` 下的文件：

| 文件 | 内容 |
| --- | --- |
| `001_init.sql` | 后台原有的表（成员、公告、模板、随机回复、陪聊等） |
| `002_bot_tables.sql` | bot 在用、但以前没写进 schema 的表（兑换码、频道、身份组、活动、投票、记忆等） |
| `003_bot_control.sql` | `bot_settings`、`bot_jobs`、`bot_heartbeat` 和任务领取函数 |
| `004_rbac.sql` | 权限：`admin_users`、`audit_logs`，并把所有表的 RLS 改成按角色控制 |

- 全部脚本都可以重复执行（`if not exists` / `create or replace`），已有数据不会被删。
- `004` 会把**执行时已经存在的所有登录账号**设为「所有者」，避免把自己锁在外面。之后新建的账号需要在「账号与权限」页分配角色。
- 还没执行 `004` 时后台也能用：所有登录账号都按「所有者」处理，页面顶部会有提示。

### 3. 配置环境变量

```bash
cp .env.local.example .env.local
```

| 变量 | 说明 |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | 项目 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **anon / public** 公钥（会打包进前端） |
| `SUPABASE_SERVICE_ROLE_KEY` | **service_role** 私钥，只在服务端用于「账号与权限」页创建 / 删除登录账号。可选 |

> ⚠️ 绝对不要把 service_role 私钥填到带 `NEXT_PUBLIC_` 前缀的变量里，否则任何访客都能拿到。

### 4. 启动

```bash
npm run dev
```

打开 <http://localhost:3000>，用 Supabase 里的账号登录。

### 5. 升级 bot

bot 需要使用 `feat/backend-control` 分支之后的版本，「立即执行」类按钮和在线状态才会工作。旧版 bot 也能照常运行，只是读不到后台的设置、不会处理任务（任务会一直排队）。

## 页面

| 分组 | 页面 | 说明 |
| --- | --- | --- |
| 概览 | 仪表盘 | bot 在线状态、近 7 天 AI 对话量、最近任务、快捷入口 |
| | Bot 任务 | 所有任务的状态、耗时、结果，可取消 / 重试，实时刷新 |
| 社群 | 成员 | 搜索、按状态 / 身份组筛选、按生日排序、批量改状态、从 Discord 同步 |
| | 身份组 · 频道 · 表情 | 同步下来的 Discord 数据；表情点一下复制代码 |
| | 生日提醒 | 提醒频道 / 时间、祝福模板、近 7 天寿星、立即发送 |
| 内容 | 公告 | 每周定时公告，可立即发送；也可以往任意频道发一条消息 |
| | 活动 | 发布新活动、重发、按职业 / 竞速榜查看报名 |
| | 投票 | 由 bot 发起投票；按钮投票的结果图 |
| | 兑换码 | 分页搜索、批量导入、导出 CSV、自动抓取设置与立即抓取 |
| AI | 人设与提示词 | 全局人设、频道总结提示词（可恢复默认），频道单独的人设 / 上下文长度 |
| | 随机回复 | 关键字 + 概率 + 性格，可选语音 TTS |
| | 陪聊 | 按频道开启，到时自动关闭 |
| | 对话记录 | /ask 与陪聊的上下文记录，可清空 |
| | 用户记忆 | 白云记住的成员信息，可改可删 |
| 系统 | Bot 设置 | 频道 / 身份组映射、/ask 频道限制、兑换码额外投放、服务器 ID |
| | 账号与权限 | 登录账号与角色（管理员以上） |
| | 审计日志 | 谁在什么时候改了什么 |

## 目录结构

```
src/
├── app/
│   ├── login/ · forbidden/       # 登录、无权限页
│   └── dashboard/                # 每个页面一个目录：page.tsx（服务端取数）
│       └── <页面>/                #   + actions.ts（Server Actions）+ *-manager.tsx（客户端交互）
├── components/
│   ├── ui/                       # shadcn/ui 基础组件
│   ├── shell/                    # 侧边栏、顶栏、bot 状态、角色上下文
│   ├── common/                   # 页头、确认框、表单弹窗、任务按钮、分页、图表…
│   ├── forms/                    # 表单、频道 / 身份组选择器、消息编辑器
│   └── features/                 # 跨页面复用的功能卡片（Bot 设置编辑器、语音开关）
├── hooks/use-action.ts           # 调用 Server Action + toast
└── lib/
    ├── actions/safe-action.ts    # defineAction：鉴权 → zod 校验 → 执行 → 审计 → 刷新
    ├── domain/                   # 各业务的类型与工具函数
    ├── bot-settings.ts           # Bot 设置项的界面元数据
    ├── jobs.ts · job-watch.ts    # 任务类型、实时跟踪任务进度
    └── supabase/                 # 浏览器端 / 服务端 / 中间件 / admin 客户端
supabase/migrations/              # 数据库迁移（按编号执行）
```

### 新增一个 Server Action

```ts
"use server";
export const doSomething = defineAction(
  {
    schema: z.object({ id: zId }),               // 表单或普通对象都能传
    role: "editor",                              // 默认 editor
    audit: (i) => ({ action: "thing.do", target: i.id }),
    revalidate: ["/dashboard/things"],
  },
  async ({ id }, { supabase, user }) => {
    // ...
    return { ok: true, message: "完成" };
  },
);
```

> `"use server"` 文件里不能把普通（非 async）箭头函数直接当参数传（例如 zod 的 `.refine(v => …)`），
> Next 会把它当成 Server Action 报错。这类 schema 放到同目录的 `schemas.ts`。

### 新增一个让 bot 执行的任务

1. 后台：在 `src/lib/jobs.ts` 的 `JOB_TYPES` 里加类型，Server Action 里 `enqueueJob(ctx, "<type>", payload)`。
2. bot：在 `jobs.js` 的 `HANDLERS` 里加同名处理函数，返回 `{ message }` 会显示在后台提示里。

### 新增一个 Bot 设置

1. bot：在使用的地方 `settings.define('<key>', 默认值)`，读取用 `settings.getString('<key>')`。
2. 后台：在 `src/lib/bot-settings.ts` 的 `SETTING_DEFS` 里加一项（界面标签、类型、分组）。

## 构建部署

```bash
npm run lint
npm run build
npm run start
```

`render.yaml` 是 Render 的部署蓝图（Node 22）。数据库类型是手写在 `src/lib/domain/` 里的；如果以后用 Supabase CLI，可以改用 `supabase gen types` 生成。
