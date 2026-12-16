# Genius Index · 天才质检器

[English](README.en.md) · MIT · v0.3.0

把一个点子写下来，捏一下鉴定官，看看还缺什么证据。分数只描述当前点子的材料，不能衡量人的智力。

![天才质检器离线首页](preview.png)

## 直接开始

从 [GitHub Releases](https://github.com/yangyuanhang0715-hash/genius-index/releases/latest) 下载并解压发行包，双击 **GeniusIndex.html**。不需要账号、模型密钥或构建工具。试试示例，再点「测一测」。Ctrl + Enter 也可以提交。

- 新颖度占 45%。机制、组合、使用场景都可能有新意。日常小改进同样值得评估，无需商业计划或自己打分。离线初评只识别少量中英文线索，完全缺乏线索时暂不评分。有部分依据时，未知维度取 5，初评上限 550。
- 选择「带证据查新」，复制任务给自己选择的联网 AI，确认愿意分享后再发送。把 JSON 粘回页面。程序检查字段和重复链接，无法判定引用真假。请打开链接核对。
- 在档案里回看、删记录或保存匿名 PNG。分数卡不含点子正文。档案保留最近 100 条，初评同题更新，查新保留不同版本。新版查新材料齐备且达到 600 分的记录进入本机候补榜，同题取最高分。旧版档案保留原评分口径，不参与候补。清除站点数据会丢失档案。

## DSH 桌面挂件

Windows 桌面版需 Node.js 20+。先启动一次 DSH，保存工作并完全退出。解压到固定目录，在项目根目录打开 PowerShell。程序会备份并更新桌面配置的 package.json，将插件目录链接到 node_modules。遇到其他路径的同名安装会拒绝覆盖。

```powershell
node install-dsh.cjs
```

重启对应的 DSH 服务和窗口。使用期间保留目录。安装了 [大肥鱼](https://github.com/MeteorNOX/DeepSeek-Balance-Whale-Widget) 时默认叠加 GI 星星博士帽。无挂件时显示原创猫头鹰。仓库不分发大肥鱼的代码和图片。适配依赖 .dshwv-img 等页面标记，宿主升级可能影响识别。

1. 单击大肥鱼本体保留原来的余额或自定义气泡，即使正在显示评分也可立即切回。单击博士帽、GI 按钮或猫头鹰查看最近一次分数。点分数看详情，无记录时点气泡开始测评。6 秒后恢复原内容。如果大肥鱼的余额显示已超时，会将原有余额短暂延长显示。不会代查余额。拖动角色只移动位置。
2. 在设置中选择大肥鱼、猫头鹰或仅 GI 入口，开关帽子和动画。Esc 收起。
3. 自动初评默认关闭。开启后在有宠物时检查输入区发送动作和文本清空，只在识别到疑似点子时冒泡。无法确认服务端发送成功，可能误判或漏掉。最近一条保留在内存，自动入档另行开启。请避免输入私密资料。

## Codex 快速安装

安装 Python 3.10+、Node.js 20+ 和 Codex CLI，在解压目录运行 PowerShell。

```powershell
python mcp_server.py --local --selftest
codex mcp add genius-index -- python -B "$((Resolve-Path ./mcp_server.py).Path)" --local
```

新开会话，输入「用 genius_quick 初评我的点子，不存档」。未发现工具时重启 Codex。此模式自动启动本机服务，使用随机端口和临时密钥，随客户端退出。卸载用 `codex mcp remove genius-index`。

## 可选 MCP 固定地址模式

建议 Node.js 20+、Python 3.10+，仅使用标准库。在项目目录运行 `node server.cjs`，另开终端运行 `python mcp_server.py --selftest`。在支持 stdio 的客户端加入以下配置，替换路径。

```json
{"mcpServers":{"genius-index":{"command":"python","args":["/absolute/path/mcp_server.py"]}}}
```

由客户端选择模型和搜索工具。可附加 [技能说明](SKILL.md)。本地 API 仅监听 127.0.0.1，默认端口 7788，若已占用，同时改服务端 GI_PORT 和客户端 GENIUS_API_URL。需要认证时给两端配置相同的 GENIUS_API_KEY。未配置密钥时同机其他进程能访问。自 v0.3.0 起，genius_score 默认不写档案。只有传入布尔值 store=true 才写入 .local/companion.json，可通过 GENIUS_INDEX_HOME 更换数据目录。不要上传本机数据。浏览器、DSH 和 MCP 档案相互独立，未加密。使用第三方模型或搜索引擎时，由相应服务接收提交的内容。

## 开发与局限

修改 app.js、engine.js 或 style.css 后运行 `node build.cjs`，再运行 `node test.cjs`。产物为单页及 dsh 目录。详见 [公开评分协议](references/protocol.md) 和 [查新方法](references/prior-art-protocol.md)。公开版本使用独立规则，不含个人档案或私有校准集。分数未经统计校准，不提供真实世界成功率。