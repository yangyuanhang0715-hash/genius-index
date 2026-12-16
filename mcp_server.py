#!/usr/bin/env python3
"""Genius Index — MCP server (stdio, zero dependencies).

This server is the public "plug" that lets any AI client (Claude Desktop,
Claude Code, Cursor, VS Code, Codex CLI, ...) use Genius Index:

    MCP client  <—stdio—>  mcp_server.py  <—HTTP(S)—>  Genius Index API

Scoring weights and calibration live on the service side. This file ships
only the protocol and the glue.

Environment variables:
    GENIUS_API_URL   base URL of the Genius Index API (default http://127.0.0.1:7788)
    GENIUS_API_KEY   optional API key, sent as header X-Genius-Key
"""
from __future__ import annotations

import json
import os
import sys
import subprocess
import secrets
import urllib.error
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
SERVER_NAME = "genius-index"
SERVER_VERSION = "0.3.0"
PROTOCOL = "2024-11-05"
API_URL = (os.environ.get("GENIUS_API_URL") or "http://127.0.0.1:7788").rstrip("/")
API_KEY = os.environ.get("GENIUS_API_KEY") or ""


def _log(msg: str) -> None:
    print(f"[genius-index] {msg}", file=sys.stderr)


class ApiError(Exception):
    pass


def _http(method: str, path: str, payload: dict | None = None, timeout: float = 60.0):
    url = API_URL + path
    data = None
    headers = {"Accept": "application/json"}
    if payload is not None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json; charset=utf-8"
    if API_KEY:
        headers["X-Genius-Key"] = API_KEY
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({})) if API_URL.startswith('http://127.0.0.1:') else urllib.request.build_opener()
        with opener.open(req, timeout=timeout) as r:
            raw = r.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", "replace")
        try:
            msg = json.loads(raw).get("error") or raw
        except Exception:  # noqa: BLE001
            msg = raw
        raise ApiError(f"HTTP {e.code}: {msg}") from e
    except Exception as e:  # noqa: BLE001
        raise ApiError(
            f"连不上 Genius Index 服务（{url}）：{e}. "
            "请确认服务在运行，或设置环境变量 GENIUS_API_URL。"
        ) from e
    try:
        return json.loads(raw) if raw.strip() else {}
    except Exception as e:  # noqa: BLE001
        raise ApiError(f"服务返回的不是 JSON: {raw[:200]}") from e


# ------------------------------------------------------------------ 工具实现

def _protocol() -> str:
    for p in (HERE / "references" / "protocol.md", HERE / "SKILL.md"):
        if p.exists():
            return p.read_text(encoding="utf-8")
    return "（协议文件缺失）"


def _suspect(text: str) -> str:
    res = _http("POST", "/api/suspect", {"text": text})
    return json.dumps(res, ensure_ascii=False, indent=2)


def _score_doc(doc: dict, store: bool = False) -> str:
    res = _http("POST", "/api/score", {"doc": doc, "store": store}, timeout=120.0)
    return res.get("report") or json.dumps(res, ensure_ascii=False, indent=2)


def _quick(args: dict) -> str:
    payload = {
        "title": args.get("title") or "",
        "pitch": args.get("pitch") or "",
        "scores": dict(args.get("scores") or {}),
    }
    if args.get("combo_rationale"):
        payload["combo_rationale"] = args["combo_rationale"]
    res = _http("POST", "/api/quick", payload, timeout=60.0)
    rec = res.get("record") or {}
    if rec.get("gi") is None:
        return "线索不足，暂不评分。" + (rec.get("next") or "")
    lines = [
        f"天才指数（草稿/预评）{rec.get('gi')} / 1000 · {rec.get('band')}",
        f"标题: {rec.get('title')}",
        f"七维: {json.dumps(rec.get('scores') or {}, ensure_ascii=False)}",
        f"状态: {rec.get('status')} · 置信度 {rec.get('confidence')}",
        "草稿不构成结论：带证据评估请先查新再调用 genius_score。",
    ]
    if rec.get("tldr"):
        lines.append("")
        lines.extend(rec["tldr"] if isinstance(rec["tldr"], list) else [str(rec["tldr"])])
    return "\n".join(lines)


def _list(top: int = 20) -> str:
    res = _http("GET", f"/api/list?limit={int(top)}")
    ideas = res.get("ideas") or []
    if not ideas:
        return "档案里还没有想法。"
    return "\n".join(
        f"{i.get('id')}  {i.get('gi') if i.get('gi') is not None else '待补充'}  {i.get('band')}  {i.get('title')}" for i in ideas
    )


def _show(rid: str) -> str:
    res = _http("GET", f"/api/show?id={urllib.request.quote(rid)}")
    return res.get("report") or json.dumps(res, ensure_ascii=False, indent=2)


def _board() -> str:
    res = _http("GET", "/api/board")
    ranked = res.get("ranked") or []
    near = res.get("near") or []
    lines = []
    if ranked:
        lines.append("上榜：")
        lines.extend(f"  #{i + 1}  {r.get('gi')}  {r.get('band')}  {r.get('title')}" for i, r in enumerate(ranked[:30]))
    else:
        lines.append("上榜：暂无（榜上宁可空着，也不拿低分凑数）。")
    if near:
        lines.append("本机候补 · 未独立核验：")
        lines.extend(f"  {r.get('gi')}  {r.get('title')}  —— {r.get('status')}" for r in near[:15])
    return "\n".join(lines)


def _sources(cat: str = "software") -> str:
    res = _http("GET", f"/api/sources?category={urllib.request.quote(cat)}")
    return json.dumps(res, ensure_ascii=False, indent=2)


# ------------------------------------------------------------------ 工具定义

_STR = {"type": "string"}

TOOLS = [
    {
        "name": "genius_protocol",
        "description": "读取天才质检器协议（七维、新颖度三层、先例字段、查新流程）。"
                       "给想法打分前先读它，照协议填 genius_score 的 JSON。",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
    },
    {
        "name": "genius_suspect",
        "description": "判断一段话里有没有疑似创意（值不值得送去做查新）。返回 SKIP、QUICK 或 DEEP。",
        "inputSchema": {
            "type": "object",
            "properties": {"text": _STR},
            "required": ["text"],
        },
    },
    {
        "name": "genius_score",
        "description": "对一条想法做完整评测：传入已按协议填好的 JSON（标题、pitch、七维分、先例、检索记录），"
                       "返回 0–1000 天才指数、段位、闸门原因、证据局限与建议。"
                       "先例检索由你（AI）自己完成，缺乏线索时暂不评分。默认不保存，用户明确要存档才传 store=true。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "doc": {"type": "object"},
                "store": {"type": "boolean", "default": False},
            },
            "required": ["doc"],
        },
    },
    {
        "name": "genius_quick",
        "description": "快速草稿分（不做检索，只能当粗估）：给 title 与七维分（0–10），"
                       "或给 N1/N2/N3 三层新颖度。返回草稿分与段位，草稿不会冒充已查新。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "title": _STR,
                "pitch": _STR,
                "scores": {"type": "object"},
                "combo_rationale": _STR,
            },
            "required": ["title"],
        },
    },
    {
        "name": "genius_list",
        "description": "列出档案里的想法（最近提交优先）。",
        "inputSchema": {
            "type": "object",
            "properties": {"top": {"type": "integer"}},
        },
    },
    {
        "name": "genius_show",
        "description": "查看某条档案的完整报告（完整 id）。",
        "inputSchema": {"type": "object", "properties": {"id": _STR}, "required": ["id"]},
    },
    {
        "name": "genius_board",
        "description": "查看本机查新候补榜。仅限新版材料齐备且至少 600 分的存档。",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "genius_sources",
        "description": "给出通用查新渠道，附品类标签（software / hardware / service / content / method ...）。",
        "inputSchema": {
            "type": "object",
            "properties": {"cat": _STR},
            "required": ["cat"],
        },
    },
]


def call_tool(name: str, args: dict) -> str:
    args = args or {}
    if name == "genius_protocol":
        return _protocol()
    if name == "genius_suspect":
        return _suspect(str(args.get("text") or ""))
    if name == "genius_score":
        doc = args.get("doc")
        if not isinstance(doc, dict):
            return json.dumps({"error": "doc 必须是对象"}, ensure_ascii=False)
        return _score_doc(doc, store=args.get("store") is True)
    if name == "genius_quick":
        return _quick(args)
    if name == "genius_list":
        return _list(int(args.get("top") or 20))
    if name == "genius_show":
        return _show(str(args.get("id") or ""))
    if name == "genius_board":
        return _board()
    if name == "genius_sources":
        return _sources(str(args.get("cat") or "software"))
    return f"未知工具：{name}"


# ------------------------------------------------------------------ JSON-RPC

def handle(msg: dict) -> dict | None:
    method = msg.get("method")
    mid = msg.get("id")
    if method == "initialize":
        return {"jsonrpc": "2.0", "id": mid, "result": {
            "protocolVersion": PROTOCOL,
            "capabilities": {"tools": {}},
            "serverInfo": {"name": SERVER_NAME, "version": SERVER_VERSION},
        }}
    if method in ("notifications/initialized", "initialized"):
        return None
    if method == "ping":
        return {"jsonrpc": "2.0", "id": mid, "result": {}}
    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": mid, "result": {"tools": TOOLS}}
    if method == "tools/call":
        params = msg.get("params") or {}
        name = params.get("name") or ""
        args = params.get("arguments") or {}
        try:
            text = call_tool(name, args)
            return {"jsonrpc": "2.0", "id": mid, "result": {
                "content": [{"type": "text", "text": text}], "isError": False}}
        except Exception as e:  # noqa: BLE001
            _log(f"tool error: {e!r}")
            return {"jsonrpc": "2.0", "id": mid, "result": {
                "content": [{"type": "text", "text": f"错误：{type(e).__name__}: {e}"}],
                "isError": True}}
    if method == "resources/list":
        return {"jsonrpc": "2.0", "id": mid, "result": {"resources": []}}
    if method == "prompts/list":
        return {"jsonrpc": "2.0", "id": mid, "result": {"prompts": []}}
    if mid is None:
        return None
    return {"jsonrpc": "2.0", "id": mid,
            "error": {"code": -32601, "message": f"Method not found: {method}"}}


def _read_message(stream):
    """兼容「按行分隔」与「Content-Length 头」两种写法。"""
    line = stream.readline()
    if not line:
        return None
    if line.lower().startswith(b"content-length:"):
        n = int(line.split(b":", 1)[1].strip())
        while True:
            h = stream.readline()
            if h in (b"\r\n", b"\n", b""):
                break
        return json.loads(stream.read(n).decode("utf-8"))
    line = line.strip()
    if not line:
        return _read_message(stream)
    return json.loads(line.decode("utf-8"))


def serve() -> None:
    out = sys.stdout.buffer
    while True:
        try:
            msg = _read_message(sys.stdin.buffer)
        except Exception as e:  # noqa: BLE001
            _log(f"bad message: {e!r}")
            break
        if msg is None:
            break
        resp = handle(msg)
        if resp is not None:
            out.write((json.dumps(resp, ensure_ascii=False) + "\n").encode("utf-8"))
            out.flush()


def selftest() -> int:
    print(f"server: {SERVER_NAME} v{SERVER_VERSION} · protocol {PROTOCOL} · api {API_URL}")
    init = handle({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}})
    assert init["result"]["serverInfo"]["name"] == SERVER_NAME
    tools = handle({"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
    print("tools:", ", ".join(t["name"] for t in tools["result"]["tools"]))
    try:
        res = handle({"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {
            "name": "genius_quick",
            "arguments": {"title": "自检样例：自动售货机卖现烤面包", "pitch": "写字楼大堂放一台",
                          "scores": {"N": 6, "U": 7, "S": 5, "F": 7, "D": 6, "T": 6, "G": 7}}}})
        text = res["result"]["content"][0]["text"]
    except Exception as e:  # noqa: BLE001
        print(f"SELFTEST FAIL: {e}")
        return 1
    print(text[:600])
    ok = "天才指数" in text
    print("SELFTEST", "PASS" if ok else "FAIL")
    return 0 if ok else 1


def run():
    if "--selftest" in sys.argv:
        raise SystemExit(selftest())
    serve()


if __name__ == "__main__":
    if "--local" not in sys.argv:
        run()
    else:
        API_KEY = secrets.token_hex(32)
        env = dict(os.environ, GI_PORT="0", GI_MANAGED="1", GENIUS_API_KEY=API_KEY)
        with subprocess.Popen(
            ["node", str(HERE / "server.cjs")], env=env,
            stdin=subprocess.PIPE, stdout=subprocess.PIPE,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        ) as child:
            line = child.stdout.readline().decode().strip()
            port = line.removeprefix("Genius Index · 127.0.0.1:")
            if not port.isdigit():
                raise SystemExit("Local scoring service failed to start")
            API_URL = "http://127.0.0.1:" + port
            run()
