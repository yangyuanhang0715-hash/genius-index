# Genius Index

[中文](README.md) · MIT · v0.3.0

An idea checker with a tiny owl, a graduation cap and a local notebook. The interface is in Chinese. The score describes evidence for an idea. It cannot measure intelligence.

![Offline landing page](preview.png)

Open **GeniusIndex.html** in a modern browser. Click 试试示例 for an example and 测一测 to check it. Novelty accounts for 45%. Consider new mechanisms, combinations and contexts. Local estimates are capped at 550/1000 and withheld when there are no clues. The local shortlist includes new evidence submissions scoring at least 600, keeping the best score per title. For research, choose 带证据查新, review the prompt before sharing it with your preferred search-enabled AI and paste its JSON back. Check the links yourself. The app checks structure and duplicates only.

For Windows desktop, open DSH once and quit it completely. With Node 20+ run `node install-dsh.cjs` in the extracted folder and reopen DSH. The installer backs up the profile manifest before changing it and links the plugin folder. Keep the folder in place. Click the whale for its original balance or custom messages. Click the owl or the GI hat, then the speech bubble. Whale mode reuses the existing bubble for six seconds and briefly restores its balance text if available. Settings (设置) offer optional integration with [Whale Widget](https://github.com/MeteorNOX/DeepSeek-Balance-Whale-Widget), an original owl or a small GI button. Whale assets are excluded. Integration depends on host DOM selectors. Automatic draft detection and saving are separate opt-ins. Detection uses send gestures and a cleared composer, so it may miss or misclassify messages.

Browser, DSH and MCP storage are separate, local and unencrypted. Exported PNGs omit idea text. The optional MCP bridge uses Python 3.10+ and Node 20+. Start `node server.cjs`, run `python mcp_server.py --selftest`, then configure your stdio client to launch Python with the absolute path to mcp_server.py. Set GENIUS_API_KEY on both sides to restrict local access. Since v0.3.0 genius_score only saves locally with explicit store=true. External AI and search providers receive what you send them.

For Codex CLI on Windows run `codex mcp add genius-index -- python -B "$((Resolve-Path ./mcp_server.py).Path)" --local` in PowerShell and start a new session. This mode starts its own local service with a temporary key and port. Try `genius_quick`.

Build with `node build.cjs` and check with `node test.cjs`. See the [rubric](references/protocol.md) for the payload format.