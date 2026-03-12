# TMDB Edge Proxy

[English](#tmdb-edge-proxy) | [中文](#中文说明)

A Supabase Edge Function that proxies [TMDB](https://www.themoviedb.org) API and image requests, with CORS support and in-memory caching. Deploy once, use as a fully **drop-in replacement** for `api.themoviedb.org` — no API key required on the client side.

[![Deploy Status](https://github.com/07freedom/tmdb-proxy/actions/workflows/deploy.yml/badge.svg)](https://github.com/07freedom/tmdb-proxy/actions/workflows/deploy.yml)
[![Fork on GitHub](https://img.shields.io/badge/Fork-this%20repo-181717?logo=github&logoColor=white)](https://github.com/07freedom/tmdb-proxy/fork)

---

## Features

- Proxies all TMDB API v3 endpoints (`/movie/*`, `/tv/*`, `/search/*`, `/person/*`, etc.)
- Proxies TMDB images (`/image/*` → `image.tmdb.org`)
- Full CORS support (any origin, suitable for browser clients)
- In-memory cache (10-minute TTL, max 1,000 entries)
- Server-side `TMDB_API_KEY` secret — clients don't need to supply their own key
- Debug mode: append `?debug=1` to inspect the proxied URL without making the actual request

---

## Deploy to Supabase

### Prerequisites

- [Supabase account](https://supabase.com) (free tier works)
- [Supabase CLI](https://supabase.com/docs/guides/cli/getting-started) installed
- A TMDB API key — get one free at [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api)

### One-time Setup

```bash
# 1. Install the Supabase CLI (if not already installed)
npm install -g supabase
# or: brew install supabase/tap/supabase

# 2. Log in
supabase login

# 3. Link to your Supabase project
#    Find YOUR_PROJECT_REF in: Supabase Dashboard → Project Settings → General
supabase link --project-ref YOUR_PROJECT_REF

# 4. Set your TMDB API key as a server-side secret
supabase secrets set TMDB_API_KEY=your_tmdb_api_key_here

# 5. Deploy the edge function (--no-verify-jwt allows anonymous access)
supabase functions deploy tmdb --no-verify-jwt
```

Your function is now live at:

```
https://YOUR_PROJECT_REF.supabase.co/functions/v1/tmdb
```

---

## TMDB API Compatibility

This proxy is **fully drop-in compatible** with the official TMDB API. Simply replace the base URLs in your app:

| Original | Proxy |
|---|---|
| `https://api.themoviedb.org/3` | `https://YOUR_PROJECT_REF.supabase.co/functions/v1/tmdb` |
| `https://image.tmdb.org` | `https://YOUR_PROJECT_REF.supabase.co/functions/v1/tmdb/image` |

Because `TMDB_API_KEY` is stored as a Supabase secret, **clients do not need to pass an `api_key` parameter**. This is ideal for media servers (e.g., Jellyfin, Emby, Infuse) or web apps where you don't want to expose your key.

> You can still pass `?api_key=...` in the request — it takes priority over the server-side secret. This makes the proxy backward-compatible with clients that always include an API key.

---

## Usage Examples

```bash
# Popular movies (no api_key needed if secret is configured)
curl "https://YOUR_PROJECT_REF.supabase.co/functions/v1/tmdb/movie/popular?language=zh-CN"

# Search
curl "https://YOUR_PROJECT_REF.supabase.co/functions/v1/tmdb/search/movie?query=Matrix&language=en-US"

# TV show details
curl "https://YOUR_PROJECT_REF.supabase.co/functions/v1/tmdb/tv/1399"

# API configuration (used by media clients to get image base URLs)
curl "https://YOUR_PROJECT_REF.supabase.co/functions/v1/tmdb/configuration"

# Image proxy
curl "https://YOUR_PROJECT_REF.supabase.co/functions/v1/tmdb/image/t/p/w500/your_poster_path.jpg" -o poster.jpg

# Debug: inspect proxied URL without making a real request
curl "https://YOUR_PROJECT_REF.supabase.co/functions/v1/tmdb/movie/popular?debug=1"
```

---

## GitHub Actions Auto-Deploy

Push-to-deploy via GitHub Actions. Add the following secrets to your repository (**Settings → Secrets and variables → Actions**):

| Secret | Description |
|---|---|
| `SUPABASE_ACCESS_TOKEN` | Personal access token from [app.supabase.com/account/tokens](https://app.supabase.com/account/tokens) |
| `SUPABASE_PROJECT_REF` | Your project reference ID (e.g. `abcdefghijklmnop`) |
| `TMDB_API_KEY` | Your TMDB API key |

The workflow at `.github/workflows/deploy.yml` will automatically deploy on every push to `main` and sync your `TMDB_API_KEY` secret.

---

## Local Development

```bash
# 1. Copy the environment template and fill in your values
cp .env.example .env

# 2. Start the local Supabase stack
supabase start

# 3. Serve the function locally with your .env
supabase functions serve tmdb --env-file .env

# 4. Run tests against the local instance
./test.sh local

# 5. (Optional) Run tests against the deployed function
./test.sh
```

---

## Configuration

| Environment Variable | Required | Description |
|---|---|---|
| `TMDB_API_KEY` | Recommended | Set via `supabase secrets set`. If omitted, clients must pass `?api_key=` in every request. |

---

---

# 中文说明

[![Deploy Status](https://github.com/07freedom/tmdb-proxy/actions/workflows/deploy.yml/badge.svg)](https://github.com/07freedom/tmdb-proxy/actions/workflows/deploy.yml)
[![Fork on GitHub](https://img.shields.io/badge/Fork-this%20repo-181717?logo=github&logoColor=white)](https://github.com/07freedom/tmdb-proxy/fork)

## 项目简介

这是一个部署在 [Supabase Edge Function](https://supabase.com/docs/guides/functions) 上的 TMDB API 代理，支持：

- 代理全部 TMDB API v3 接口（电影、剧集、搜索等）
- 代理 TMDB 图片（`/image/*`）
- 全 CORS 支持（适合浏览器直接调用）
- 内存缓存（10 分钟 TTL，最多 1000 条）
- 服务端存储 `TMDB_API_KEY`，**客户端无需暴露 API Key**

---

## 部署到 Supabase

### 前置条件

- [Supabase 账号](https://supabase.com)（免费套餐即可）
- 安装 [Supabase CLI](https://supabase.com/docs/guides/cli/getting-started)
- TMDB API Key（在 [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api) 免费申请）

### 步骤

```bash
# 1. 安装 Supabase CLI（如未安装）
npm install -g supabase
# 或：brew install supabase/tap/supabase

# 2. 登录
supabase login

# 3. 关联你的 Supabase 项目
#    项目 REF 在：Supabase 控制台 → Project Settings → General
supabase link --project-ref 你的项目REF

# 4. 将 TMDB API Key 设置为服务端 Secret（客户端不可见）
supabase secrets set TMDB_API_KEY=你的TMDB_API_KEY

# 5. 部署函数（--no-verify-jwt 允许匿名访问，无需登录）
supabase functions deploy tmdb --no-verify-jwt
```

部署成功后，你的代理地址为：

```
https://你的项目REF.supabase.co/functions/v1/tmdb
```

---

## 与 TMDB API 的兼容性

本代理**完全兼容** TMDB 官方 API，只需在你的应用（媒体服务器、刮削工具等）中把基础地址替换：

| 原地址 | 代理地址 |
|---|---|
| `https://api.themoviedb.org/3` | `https://你的项目REF.supabase.co/functions/v1/tmdb` |
| `https://image.tmdb.org` | `https://你的项目REF.supabase.co/functions/v1/tmdb/image` |

由于 `TMDB_API_KEY` 已存储在服务端，**客户端无需传递 `api_key` 参数**，适合在 Jellyfin、Emby、Infuse 等媒体服务器的刮削配置中使用，避免 API Key 外泄。

---

## 自动部署（GitHub Actions）

在 GitHub 仓库的 **Settings → Secrets and variables → Actions** 中添加以下三个 Secret：

| Secret 名称 | 说明 |
|---|---|
| `SUPABASE_ACCESS_TOKEN` | 在 [app.supabase.com/account/tokens](https://app.supabase.com/account/tokens) 生成 |
| `SUPABASE_PROJECT_REF` | 你的项目 REF（如 `abcdefghijklmnop`） |
| `TMDB_API_KEY` | 你的 TMDB API Key |

配置好后，每次推送到 `main` 分支，`.github/workflows/deploy.yml` 会自动部署最新代码并同步 Secret。

---

## 使用示例

```bash
# 热门电影
curl "https://你的项目REF.supabase.co/functions/v1/tmdb/movie/popular?language=zh-CN"

# 搜索
curl "https://你的项目REF.supabase.co/functions/v1/tmdb/search/movie?query=流浪地球&language=zh-CN"

# 图片代理
curl "https://你的项目REF.supabase.co/functions/v1/tmdb/image/t/p/w500/your_poster.jpg" -o poster.jpg
```

---

## 本地开发

```bash
cp .env.example .env        # 填写你的 TMDB_API_KEY 和 SUPABASE_URL
supabase start
supabase functions serve tmdb --env-file .env
./test.sh local             # 本地测试
```
