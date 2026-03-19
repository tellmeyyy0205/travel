# 欢迎使用你的秒哒应用代码包
秒哒应用链接
    URL:https://www.miaoda.cn/projects/app-ad2lxpsxjhfl

## 介绍

项目介绍

## 目录结构

```
├── README.md # 说明文档
├── components.json # 组件库配置
├── index.html # 入口文件
├── package.json # 包管理
├── postcss.config.js # postcss 配置
├── public # 静态资源目录
│   ├── favicon.png # 图标
│   └── images # 图片资源
├── src # 源码目录
│   ├── App.tsx # 入口文件
│   ├── components # 组件目录
│   ├── contexts # 上下文目录
│   ├── db # 数据库配置目录
│   ├── hooks # 通用钩子函数目录
│   ├── index.css # 全局样式
│   ├── layout # 布局目录
│   ├── lib # 工具库目录
│   ├── main.tsx # 入口文件
│   ├── routes.tsx # 路由配置
│   ├── pages # 页面目录
│   ├── services  # 数据库交互目录
│   ├── types   # 类型定义目录
├── tsconfig.app.json  # ts 前端配置文件
├── tsconfig.json # ts 配置文件
├── tsconfig.node.json # ts node端配置文件
└── vite.config.ts # vite 配置文件
```

## 技术栈

Vite、TypeScript、React、Supabase

## 本地开发

### 如何在本地编辑代码？

您可以选择 [VSCode](https://code.visualstudio.com/Download) 或者您常用的任何 IDE 编辑器，唯一的要求是安装 Node.js 和 npm.

### 环境要求

```
# Node.js ≥ 20
# npm ≥ 10
例如：
# node -v   # v20.18.3
# npm -v    # 10.8.2
```

具体安装步骤如下：

### 在 Windows 上安装 Node.js

```
# Step 1: 访问Node.js官网：https://nodejs.org/，点击下载后，会根据你的系统自动选择合适的版本（32位或64位）。
# Step 2: 运行安装程序：下载完成后，双击运行安装程序。
# Step 3: 完成安装：按照安装向导完成安装过程。
# Step 4: 验证安装：在命令提示符（cmd）或IDE终端（terminal）中输入 node -v 和 npm -v 来检查 Node.js 和 npm 是否正确安装。
```

### 在 macOS 上安装 Node.js

```
# Step 1: 使用Homebrew安装（推荐方法）：打开终端。输入命令brew install node并回车。如果尚未安装Homebrew，需要先安装Homebrew，
可以通过在终端中运行如下命令来安装：
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
或者使用官网安装程序：访问Node.js官网。下载macOS的.pkg安装包。打开下载的.pkg文件，按照提示完成安装。
# Step 2: 验证安装：在命令提示符（cmd）或IDE终端（terminal）中输入 node -v 和 npm -v 来检查 Node.js 和 npm 是否正确安装。
```

### 安装完后按照如下步骤操作：

```
# Step 1: 下载代码包
# Step 2: 解压代码包
# Step 3: 用IDE打开代码包，进入代码目录
# Step 4: IDE终端输入命令行，安装依赖：npm i
# Step 5: IDE终端输入命令行，启动开发服务器：npx vite --host 127.0.0.1
```

### 如何开发后端服务？

配置环境变量，安装相关依赖
如需使用数据库，请使用 supabase 官方版本或自行部署开源版本的 Supabase

### 如何配置应用中的三方 API？

本项目用到了 2 个 Edge Function 来对接三方服务，请在 Supabase Functions 侧配置密钥（不要放在前端 `.env`）：

- **`parse-itinerary`**：调用火山方舟 / 豆包多模态（Ark Responses API）
- **`check-flight-status`**：调用 AviationStack 航班查询

#### 前端环境变量（浏览器侧）

复制 `.env.example` 为 `.env`，填入：

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

#### Supabase Edge Functions 环境变量（服务端）

1) 复制 `supabase/.env.example` 为 `supabase/.env`，填入：

- `DOUBAO_API_KEY`
- `AVIATIONSTACK_API_KEY`

2) 使用 Supabase CLI 一次性写入 secrets（需要你已登录/链接到项目）：

```bash
supabase secrets set --env-file supabase/.env
```

3) 部署（或重新部署）两个函数：

```bash
supabase functions deploy parse-itinerary
supabase functions deploy check-flight-status
```

### 登录界面与多用户隔离

应用提供 **登录 / 注册** 和 **先体验（匿名）** 两种方式：

- **邮箱登录 / 注册**：数据与账号绑定，换设备登录可看到同一份行程。
- **先体验**：不注册，使用匿名账号，数据仅保存在当前设备/浏览器。

**数据库如何与登录关联（无需额外“链接”）：**

- 用户登录或匿名登录后，Supabase 会为每次请求带上 **JWT**，其中包含当前用户的 `user_id`。
- 数据库已通过 **RLS（行级安全）** 配置：行程表、提醒表、存储桶都按 `auth.uid()` 过滤，只允许读写「当前用户」的数据。
- 前端调用 `supabase.from('itineraries').select()` 等 API 时，无需在代码里传 `user_id`；服务端会根据 JWT 自动只返回/修改该用户的数据。  
  因此只要用户先完成登录（或体验模式），数据库的“按人隔离”是自动生效的，不需要再单独做“数据库链接”配置。

**上线前必做：**

1. **启用邮箱与匿名登录**  
   在 Supabase 控制台：**Authentication → Providers** 中开启 **Email**（邮箱登录/注册）和 **Anonymous sign-in**（先体验）。

2. **执行多用户迁移**  
   在项目根目录执行（已链接项目时）：
   ```bash
   npx supabase db push
   ```
   或把 `supabase/migrations/00002_add_user_id_and_rls_per_user.sql` 里的 SQL 复制到 Supabase **SQL 编辑器** 中执行。

3. **（可选）把已有数据归到当前账号**  
   若你在上线前已经用当前项目录过行程，迁移后这些行的 `user_id` 会为 NULL，默认谁也看不到。若要归到你当前登录的账号，在 Supabase **SQL 编辑器** 执行（将 `YOUR_USER_ID` 换成你的用户 ID，可在 Authentication → Users 里查看）：
   ```sql
   UPDATE itineraries SET user_id = 'YOUR_USER_ID' WHERE user_id IS NULL;
   ```

## 部署上线

前端和数据库（Supabase）都就绪后，按下面步骤即可上线。

### 一、Supabase 侧（后端）检查

在本地已链接 Supabase 项目（`supabase link`）的前提下：

1. **数据库迁移**  
   ```bash
   npx supabase db push
   ```
   确保 `00001`、`00002`、`00003` 等迁移均已应用。

2. **Edge Functions 部署**  
   ```bash
   supabase functions deploy parse-itinerary
   supabase functions deploy check-flight-status
   ```

3. **Secrets 配置**  
   在 `supabase/.env` 中配置好 `DOUBAO_API_KEY`、`AVIATIONSTACK_API_KEY`，然后执行：
   ```bash
   supabase secrets set --env-file supabase/.env
   ```

4. **Auth 与 RLS**  
   - 在 Supabase 控制台 **Authentication → Providers** 中开启 **Email** 和 **Anonymous sign-in**。  
   - 确认 RLS 策略已随迁移生效（行程、提醒、存储按 `auth.uid()` 隔离）。

5. **本地 config**  
   若你本地用 `supabase start` 调试过 Edge Function，需确保线上函数使用 **Supabase 云端项目** 的 URL/Key，而不是本地 `.env` 里的本地 URL。

### 二、前端构建

在项目根目录执行：

```bash
npm run build:prod
```

或直接：

```bash
npx vite build
```

构建产物在 `dist/` 目录，为静态文件（HTML/CSS/JS），可部署到任意静态托管。

### 三、前端静态托管（任选一种）

将 `dist/` 目录部署到以下任一平台即可对外访问。

| 方式 | 说明 |
|------|------|
| **Vercel** | 根目录选本项目，Build 命令填 `npm run build:prod`，输出目录填 `dist`；在 Project Settings → Environment Variables 中配置 `VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY`。 |
| **Netlify** | Build 命令：`npm run build:prod`，Publish directory：`dist`；在 Site settings → Environment variables 中配置上述两个变量。 |
| **Cloudflare Pages** | 同上，Build 命令与输出目录一致，在 Pages 项目的 Environment variables 中配置。 |
| **自有服务器 / Nginx** | 将 `dist/` 内容上传到服务器，配置 Nginx/Apache 指向该目录；无需在服务器上设置 Node。 |

**重要**：  
- 生产环境必须配置 **VITE_SUPABASE_URL** 和 **VITE_SUPABASE_ANON_KEY**，且与当前使用的 Supabase 项目一致（一般为 `https://<project-ref>.supabase.co` 和该项目 Settings → API 中的 `anon` key）。  
- 若使用自定义域名，在托管平台绑定域名即可；Supabase 端一般无需改配置。

### 四、上线后验证

1. 打开部署后的前端地址，能正常打开登录/首页。  
2. 使用「先体验」或邮箱注册登录，能进入行程列表。  
3. 上传行程图片或输入文字，能解析并看到行程与推荐。  
4. 在 Supabase 控制台 **Authentication → Users**、**Table Editor** 中确认有新用户和数据。

按以上步骤完成后，差旅管家即可正式对外使用。

---

## 了解更多

您也可以查看帮助文档：[源码导出](https://cloud.baidu.com/doc/MIAODA/s/Xmewgmsq7)，了解更多详细内容。
