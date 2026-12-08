#!/usr/bin/env python3
"""Baseline + experiments for llama-server on a CPU-only machine.

Standard library only. Talks to 127.0.0.1 only. Writes only inside --out.

  python ngram-pilot.py --selftest
  python ngram-pilot.py --server C:\\llama\\llama-server.exe --model C:\\models\\model.gguf
"""
import argparse
import json
import os
import platform
import random
import socket
import statistics
import subprocess
import sys
import time
import urllib.request

NGRAM_SHORT = ["--spec-type", "ngram-simple", "--spec-ngram-simple-size-n", "4",
               "--spec-ngram-simple-size-m", "8"]

# name -> (threads or None for --threads, extra server args)
CONFIGS = {
    "base": (None, []),
    "t2": (2, []),
    "t3": (3, []),
    "ngram_mod_default": (None, ["--spec-type", "ngram-mod"]),
    "ngram_mod_short": (None, ["--spec-type", "ngram-mod", "--spec-ngram-mod-n-match", "8",
                               "--spec-ngram-mod-n-min", "2", "--spec-ngram-mod-n-max", "16"]),
    "ngram_simple_short": (None, NGRAM_SHORT),
}


def tool(name, desc, **props):
    return {"type": "function", "function": {"name": name, "description": desc, "parameters": {
        "type": "object", "properties": {k: {"type": v} for k, v in props.items()},
        "required": list(props)}}}


TOOLS = [
    tool("read_file", "Read a text file", path="string"),
    tool("write_note", "Save a note with a title", title="string", body="string"),
    tool("add", "Add two integers", a="integer", b="integer"),
    tool("set_timer", "Start a countdown timer", minutes="integer"),
    tool("search_web", "Search the web", query="string"),
]

LONG = ("The experiment log for run 17 shows that the cache was cold, the model file was "
        "quantized to four bits, the thread count was four, and the machine was otherwise idle "
        "during the whole measurement window.")

# (id, user message, expected tool or None, expected arguments)
TASKS = [
    ("read", "Read the file notes/today.txt", "read_file", {"path": "notes/today.txt"}),
    ("add", "Use the add tool on 4817 and 2956.", "add", {"a": 4817, "b": 2956}),
    ("timer", "Set a timer for 25 minutes.", "set_timer", {"minutes": 25}),
    ("copy", "Save a note titled Run17 with exactly this body: " + LONG,
     "write_note", {"title": "Run17", "body": LONG}),
    ("ar_timer", "اضبط مؤقت لمدة 40 دقيقة", "set_timer", {"minutes": 40}),
    ("ar_read", "اقرأ الملف docs/plan.md", "read_file", {"path": "docs/plan.md"}),
    ("no_tool", "Say hello in one short sentence. Do not use any tool.", None, {}),
]

SYSTEM = "You are a precise assistant. Use a tool only when the request needs it.\n" + "\n".join(
    f"Rule {i}: copy file names, numbers and quoted text exactly as the user wrote them."
    for i in range(1, 25))


def score(message, want_tool, want_args):
    calls = message.get("tool_calls") or []
    if want_tool is None:
        return not calls
    if len(calls) != 1 or calls[0]["function"]["name"] != want_tool:
        return False
    try:
        got = json.loads(calls[0]["function"]["arguments"])
    except (ValueError, TypeError):
        return False
    return got == want_args


def output_key(message):
    calls = [(c["function"]["name"], c["function"]["arguments"]) for c in message.get("tool_calls") or []]
    return json.dumps([message.get("content"), calls], ensure_ascii=False)


def med(values):
    values = [v for v in values if v is not None]
    return round(statistics.median(values), 2) if values else None


def summarize(rows):
    groups = {}
    for r in rows:
        groups.setdefault((r["config"], r["cache"], r["task"]), []).append(r)
    out = []
    for (config, cache, task), g in sorted(groups.items()):
        base = {r["output"] for r in rows if r["config"] == "base" and r["task"] == task and r["cache"] == cache}
        drafted = sum(r["draft_n"] or 0 for r in g)
        out.append({
            "config": config, "cache": cache, "task": task, "n": len(g),
            "wall_s": med([r["wall_s"] for r in g]),
            "wall_min": round(min(r["wall_s"] for r in g), 2),
            "wall_max": round(max(r["wall_s"] for r in g), 2),
            "prompt_tps": med([r["prompt_tps"] for r in g]),
            "gen_tps": med([r["gen_tps"] for r in g]),
            "cache_n": med([r["cache_n"] for r in g]),
            "drafted": drafted,
            "accept": round(sum(r["draft_ok"] or 0 for r in g) / drafted, 2) if drafted else None,
            "correct": f"{sum(r['correct'] for r in g)}/{len(g)}",
            "same_as_base": f"{sum(r['output'] in base for r in g)}/{len(g)}" if base else "-",
        })
    return out


def markdown(info, summary):
    cols = list(summary[0])
    lines = ["# Local CPU benchmark", "", "```json", json.dumps(info, ensure_ascii=False, indent=2), "```", "",
             "|" + "|".join(cols) + "|", "|" + "---|" * len(cols)]
    lines += ["|" + "|".join(str(r[c]) for c in cols) + "|" for r in summary]
    return "\n".join(lines) + "\n"


def run_quiet(cmd):
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
        return (p.stdout + p.stderr).strip()
    except (OSError, subprocess.SubprocessError):
        return None


def machine_info():
    info = {"os": platform.platform(), "cpu": platform.processor(), "logical_cpus": os.cpu_count()}
    if platform.system() == "Windows":
        ps = ["powershell", "-NoProfile", "-Command"]
        info["cpu"] = run_quiet(ps + ["(Get-CimInstance Win32_Processor).Name"])
        # one line per installed stick: bytes and speed (tells single vs dual channel)
        info["ram_sticks"] = run_quiet(ps + [
            "Get-CimInstance Win32_PhysicalMemory | ForEach-Object { \"$($_.DeviceLocator) $($_.Capacity) $($_.Speed)\" }"])
    elif os.path.exists("/proc/meminfo"):
        with open("/proc/meminfo") as f:
            info["ram"] = f.readline().strip()
    return info


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


# no proxy: traffic must stay on this machine
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def post(port, body):
    req = urllib.request.Request(f"http://127.0.0.1:{port}/v1/chat/completions",
                                 json.dumps(body).encode(), {"Content-Type": "application/json"})
    with OPENER.open(req, timeout=50) as r:
        return json.load(r)


def wait_ready(port, proc, log):
    for _ in range(100):
        if proc.poll() is not None:
            sys.exit(f"llama-server stopped early. See {log}")
        try:
            with OPENER.open(f"http://127.0.0.1:{port}/health", timeout=2) as r:
                if r.status == 200:
                    return
        except OSError:
            pass
        time.sleep(0.5)
    sys.exit(f"llama-server not ready. See {log}")


def request(task_msg, cache):
    return {"messages": [{"role": "system", "content": SYSTEM}, {"role": "user", "content": task_msg}],
            "tools": TOOLS, "temperature": 0, "seed": 1, "max_tokens": 160, "cache_prompt": cache,
            "chat_template_kwargs": {"enable_thinking": False}}


def run_config(args, name, rnd, out):
    threads, extra = CONFIGS[name]
    port = free_port()
    log = os.path.join(out, f"server_{name}_{rnd}.log")
    cmd = [args.server, "-m", args.model, "--host", "127.0.0.1", "--port", str(port), "-c", "2048",
           "-np", "1", "-ngl", "0", "--jinja", "-t", str(threads or args.threads), "-tb", str(threads or args.threads)] + extra
    rows = []
    with open(log, "w", encoding="utf-8") as lf:
        proc = subprocess.Popen(cmd, stdout=lf, stderr=subprocess.STDOUT)
        try:
            wait_ready(port, proc, log)
            for cache in [True]:
                post(port, request("Say OK.", cache))  # warmup, not recorded
                for tid, msg, want_tool, want_args in TASKS:
                    if available_mib() < 2560:
                        raise RuntimeError("available WSL RAM below 2560 MiB")
                    start = time.perf_counter()
                    res = post(port, request(msg, cache))
                    wall = time.perf_counter() - start
                    m, t = res["choices"][0]["message"], res.get("timings", {})
                    rows.append({
                        "config": name, "cache": cache, "task": tid, "round": rnd, "wall_s": wall,
                        "prompt_tps": t.get("prompt_per_second"), "gen_tps": t.get("predicted_per_second"),
                        "cache_n": t.get("cache_n"), "draft_n": t.get("draft_n"),
                        "draft_ok": t.get("draft_n_accepted"),
                        "correct": score(m, want_tool, want_args), "output": output_key(m),
                        "usage": res.get("usage"), "timings": t, "wsl_ram_available_mib": available_mib()})
        finally:
            proc.terminate()
            try:
                proc.wait(30)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait(5)
    return rows


def selftest():
    call = {"tool_calls": [{"function": {"name": "add", "arguments": '{"a":1,"b":2}'}}]}
    assert score(call, "add", {"a": 1, "b": 2})
    assert not score(call, "add", {"a": 1, "b": 3})
    assert not score(call, None, {})
    assert score({"content": "hi"}, None, {})
    assert not score({"tool_calls": [{"function": {"name": "add", "arguments": "{bad"}}]}, "add", {})
    row = {"config": "base", "cache": True, "task": "add", "wall_s": 2.0, "prompt_tps": 10, "gen_tps": 5,
           "cache_n": 3, "draft_n": None, "draft_ok": None, "correct": True, "output": output_key(call)}
    other = dict(row, config="t2", wall_s=4.0, draft_n=10, draft_ok=5, output="different")
    s = summarize([row, dict(row, wall_s=4.0), other])
    assert s[0]["wall_s"] == 3.0 and s[0]["correct"] == "2/2" and s[0]["same_as_base"] == "2/2"
    assert s[1]["accept"] == 0.5 and s[1]["same_as_base"] == "0/1"
    assert "|config|" in markdown({}, s)
    body = request("x", False)
    assert body["cache_prompt"] is False and json.dumps(body)
    print("selftest OK")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--server")
    ap.add_argument("--model")
    ap.add_argument("--threads", type=int, default=4)
    ap.add_argument("--rounds", type=int, default=5)
    ap.add_argument("--out", default="local_benchmark_results")
    ap.add_argument("--selftest", action="store_true")
    args = ap.parse_args()
    if args.selftest:
        return selftest()
    if not (args.server and args.model):
        ap.error("--server and --model are required")
    out = os.path.join(args.out, time.strftime("%Y%m%d-%H%M%S"))
    os.makedirs(out)
    info = machine_info()
    info.update(model=os.path.basename(args.model), model_bytes=os.path.getsize(args.model),
                server_version=run_quiet([args.server, "--version"]), threads=args.threads, rounds=args.rounds)
    info.update(safety_stop_wsl_available_mib=2560, context=2048, cache_prompt_requested=True,
                design="local WSL CPU-only pilot; forward/reverse blocks; 2 synthetic tasks; no tool execution",
                model_sha256="5ba1edf4bc3571bf0a093335eb5adef0685a7a4196404a3f5e425af3545857bf",
                configs=CONFIGS)
    rows = []
    for rnd in range(args.rounds):
        order = list(CONFIGS) if rnd % 2 == 0 else list(reversed(CONFIGS))
        for name in order:
            print(f"round {rnd + 1}/{args.rounds}: {name}", flush=True)
            rows += run_config(args, name, rnd, out)
            with open(os.path.join(out, "raw.json"), "w", encoding="utf-8") as f:
                json.dump({"info": info, "rows": rows}, f, ensure_ascii=False, indent=1)
    with open(os.path.join(out, "summary.md"), "w", encoding="utf-8") as f:
        f.write(markdown(info, summarize(rows)))
    print("done:", os.path.join(out, "summary.md"))


def available_mib():
    with open("/proc/meminfo", encoding="ascii") as f:
        return next(int(s.split()[1]) // 1024 for s in f if s.startswith("MemAvailable:"))

if __name__ == "__main__":
    CONFIGS = {name: CONFIGS[name] for name in ("base", "ngram_mod_default", "ngram_mod_short")}
    TASKS = [task for task in TASKS if task[0] in ("add", "copy")]
    TOOLS = [t for t in TOOLS if t["function"]["name"] in ("add", "write_note")]
    SYSTEM = "Use the matching synthetic tool. Copy numbers and quoted text exactly. Do not execute tools."
    main()
