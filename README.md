# Genius Index · 天才质检器

> 这个点子，有天才指数吗？

一个 **MCP 插件**：让任何支持 [Model Context Protocol](https://modelcontextprotocol.io) 的 AI 客户端
都能给想法做「查新 + 严格打分」。

不是夸你的想法，是动手前的一站式检查：

1. 别人做没做过（产品 / 商品 / 门店）
2. 有没有人提过（论文 / 专利 / 帖子）
3. 这个想法本身有几分成色（七维）
4. 分数、证据、可信区间、下一步最小验证

**「新」是门票**：新颖度权重最高，并给总分设天花板——不新的点子，其余维度再漂亮也上不去。

## 架构

```
AI 客户端 (Claude / Cursor / Codex / VS Code ...)
        │  MCP (stdio)
        ▼
mcp_server.py        ← 本仓库（插件壳 + 公开协议）
        │  HTTP
        ▼
Genius Index 服务      ← 评分权重、校准、档案都在服务端
```

- 本仓库只带：MCP 协议壳、公开协议文本（七维、新颖度三层、先例字段、检索流程、输入 JSON 格式）。
- 评分权重、闸门阈值、校准集留在服务端，不在仓库里。
- 先例的检索由 AI 客户端完成（它自己能联网/搜索），服务只负责打分与建档。

## 安装

要求：Python 3.10+，无需任何第三方依赖。先确认 Genius Index 服务在运行（默认 `http://127.0.0.1:7788`）。

环境变量：

| 变量 | 说明 | 默认 |
|---|---|---|
| `GENIUS_API_URL` | 服务地址 | `http://127.0.0.1:7788` |
| `GENIUS_API_KEY` | 可选；请求头 `X-Genius-Key` | 空（不校验） |

### Claude Desktop

`claude_desktop_config.json`：

```json
{
  "mcpServers": {
    "genius-index": {
      "command": "python",
      "args": ["C:/path/to/genius-index/mcp_server.py"],
      "env": { "GENIUS_API_URL": "http://127.0.0.1:7788" }
    }
  }
}
```

### Claude Code

```bash
claude mcp add genius-index -e GENIUS_API_URL=http://127.0.0.1:7788 -- python C:/path/to/genius-index/mcp_server.py
```

### Cursor

`~/.cursor/mcp.json`（或项目内 `.cursor/mcp.json`）：

```json
{
  "mcpServers": {
    "genius-index": {
      "command": "python",
      "args": ["C:/path/to/genius-index/mcp_server.py"],
      "env": { "GENIUS_API_URL": "http://127.0.0.1:7788" }
    }
  }
}
```

### VS Code

`.vscode/mcp.json`：

```json
{
  "servers": {
    "genius-index": {
      "type": "stdio",
      "command": "python",
      "args": ["C:/path/to/genius-index/mcp_server.py"],
      "env": { "GENIUS_API_URL": "http://127.0.0.1:7788" }
    }
  }
}
```

### Codex CLI

`~/.codex/config.toml`：

```toml
[mcp_servers.genius-index]
command = "python"
args = ["C:/path/to/genius-index/mcp_server.py"]
env = { GENIUS_API_URL = "http://127.0.0.1:7788" }
```

### 其他 MCP 客户端（stdio）

凡是支持 stdio MCP 的客户端：`command = python`，`args = [本仓库 mcp_server.py 的绝对路径]`，环境变量同上。

## 远程 MCP（Streamable HTTP）

服务端同时提供远程 MCP 端点，不用装本地 Python 也能接：

```
POST https://<你的服务地址>/mcp
Content-Type: application/json
Accept: application/json, text/event-stream
```

支持 Streamable HTTP 的客户端（Claude Code / Cursor / VS Code / ChatGPT Connectors 等）直接用 `mcp` URL：

```bash
# Claude Code
claude mcp add --transport http genius-index https://<host>/mcp
```

```json
// Cursor（.cursor/mcp.json）
{ "mcpServers": { "genius-index": { "url": "https://<host>/mcp" } } }
```

```json
// VS Code（.vscode/mcp.json）
{ "servers": { "genius-index": { "type": "http", "url": "https://<host>/mcp" } } }
```

**ChatGPT（网页端）**：设置 → 连接器（Connectors）→ 新建连接器，URL 填 `https://<host>/mcp`；
需要你的账号支持自定义连接器（Plus/Pro/Team 或开发者模式）。ChatGPT 只支持远程 MCP，不能用本仓库的 stdio 版。

> 注意：远程模式把 Genius Index 服务暴露在公网。服务端可用 `GENIUS_API_KEY` 打开 API 校验（`/api/*` 需带
> `X-Genius-Key`，`/mcp` 端点不受该开关影响，ChatGPT 连接器要的就是匿名可访问的远程 MCP）。
> 如果只是自己临时用，用隧道把本机 7788 映射出去即可（URL 会随隧道轮换）。

## 公开体验版与隐私边界（重要）

**公开服务和本机完整版是两个独立进程，不是同一个服务切换模式。**（本仓库只分发 MCP 客户端与协议；服务端引擎不随仓库公开，下表的 `app/` 路径指部署方的服务端目录。）

| 进程 | 端口 | 暴露范围 | 能碰到什么 |
|---|---|---|---|
| 本机完整版 `app/server.py` | `127.0.0.1:7788` | **只绑本机，绝不对公网做端口映射或隧道** | 个人档案、收件箱、投票、`/me`、`/board`、`/plan` |
| 公开体验版 `app/public_server.py` | `127.0.0.1:7789` | 隧道 / 反向代理只指向这个端口 | 只读公开协议 + 无状态预评 |

公开版进程里**没有任何**个人档案 / 收件箱 / 讨论页 / 榜单的代码路径：

- 只开放：首页、`/api/health`、`/api/state`（仅本次预评的内存结果，最多 200 条）、`/api/idea`（无状态预评：只按这句话本身打分，不查先例、不落库、不读盘上个人数据）、`/mcp`
- `/mcp` 只暴露 5 个工具：`genius_protocol` / `genius_suspect` / `genius_sources` / `genius_quick` / `genius_score`；`genius_score` 永远不落盘（忽略传入的 `store`）
- 其余路径一律 **404/403**；页面与卡片在返回前剥掉作者水印、注释和名字
- 本机完整版里按 Host 判断访客的检查仍然保留，但只当**纵深防御**，**不作为安全边界**（Host 头可以伪造）
- 公网隧道只做 `ssh -R 80:127.0.0.1:7789 ...`，**绝不指向 7788**；部署后请自己验证公网 `/plan` `/me` `/board` 均为 404

## 工具

| 工具 | 作用 |
|---|---|
| `genius_protocol` | 读完整协议（七维、新颖度三层、先例字段、输入 JSON） |
| `genius_suspect` | 判断一段话里有没有疑似创意（DEEP / QUICK / SKIP） |
| `genius_sources` | 按品类拿必查信息源矩阵 |
| `genius_quick` | 快速草稿分（不检索，只做粗估） |
| `genius_score` | 正式打分：传入按协议填好的 JSON，返回报告与档案号 |
| `genius_show` | 查看某条档案的完整报告 |
| `genius_list` | 列出档案（按分数排序） |
| `genius_board` | 查看榜单与候补池 |

## 典型对话

> **用户**：我想做一个给小区独居老人的每日报平安工具，子女能看见异常提醒。
>
> **AI**：先调用 `genius_protocol` → 自己检索先例 → 填 JSON → 调 `genius_score`：
> 给出天才指数（0–1000）、段位、最接近的先例、闸门原因、可信区间和一周内能做的最小验证。

## 常见问题

- **连不上服务**：工具返回 `连不上 Genius Index 服务…`，检查服务是否运行、`GENIUS_API_URL` 是否正确。
- **为什么没有权重表**：权重与校准在服务端，公开仓库只带协议与调用壳。
- **草稿分和正式分的区别**：`genius_quick` 不检索，只做粗估；正式分要先查新，并且有闸门（新颖度不够会压分）。

## 协议与许可

- 公开协议：`SKILL.md`、`references/protocol.md`
- 检索方法：`references/prior-art-protocol.md`
- 许可：MIT（见 LICENSE）
