#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""上传 GitHub 前的敏感信息检查（PML 仓库）。

在仓库根目录运行：
    python 98_环境配置/check_secrets.py

检查三类问题：
  1. 不应提交的文件（.git / .venv / .local / .idea / 密钥文件 / 凭据/代理配置等）；
  2. 文本里的敏感模式（token、私钥、邮箱、代理地址、绝对路径、GitHub token 等）；
  3. git 暂存区里是否混入了上述内容（若已 git add，会额外核对）。

退出码：0 = 干净；1 = 发现问题（需处理后重跑）；2 = 参数/环境错误。
本脚本只读，不会修改任何文件。
"""

from __future__ import annotations

import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# ---------- 1. 不应出现在本仓库里的文件 / 目录 ----------
FORBIDDEN_NAMES = {
    ".env", ".env.local", ".env.production", "credentials.json", "token.json",
    "id_rsa", "id_ed25519", "id_dsa", "id_ecdsa",
    "gh_hosts.yml", "hosts.yml", ".gitconfig", ".npmrc", ".pypirc",
    "settings.json",  # VS Code / 工具的账号配置，可能含 token
}
FORBIDDEN_DIRS = {".git", ".venv", "venv", ".idea", ".local", ".cache", "__pycache__", ".ipynb_checkpoints"}
# 扩展名本身敏感（密钥、证书、签名）
FORBIDDEN_SUFFIXES = {".pem", ".key", ".p12", ".pfx", ".crt", ".der", ".asc", ".gpg", ".pgp", ".kdbx"}

# ---------- 2. 文本敏感模式 ----------
# (名称, 正则, 说明)
PATTERNS = [
    ("GitHub token", re.compile(r"gh[pousr]_[A-Za-z0-9]{20,}"), "GitHub Personal Access Token"),
    ("OpenAI key", re.compile(r"sk-[A-Za-z0-9]{20,}"), "OpenAI API Key"),
    ("AWS access key", re.compile(r"AKIA[0-9A-Z]{16}"), "AWS Access Key ID"),
    ("Slack token", re.compile(r"xox[baprs]-[A-Za-z0-9-]{10,}"), "Slack Token"),
    ("私钥块", re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----"), "私钥内容"),
    ("带权限的 URL", re.compile(r"https?://[^/\s:@]+:[^/\s@]+@"), "URL 里嵌了用户名:密码"),
    ("本机代理", re.compile(r"127\.0\.0\.1:7890|localhost:7890"), "本地代理地址（E:\\code\\git 配置）"),
    ("Windows 绝对路径", re.compile(r"[A-Za-z]:\\Users\\|\bF:\\Product\\|\bE:\\code\\"), "本机绝对路径"),
    ("授权头", re.compile(r"(?i)authorization\s*[:=]\s*['\"]?(?:Bearer|Basic)\s+\S+"), "Authorization 头"),
    ("密码赋值", re.compile(r"(?i)(?:password|passwd|secret|api[_-]?key)\s*[:=]\s*['\"][^'\"]{6,}['\"]"), "疑似密码/密钥赋值"),
]

# 允许的例外：这些文件里出现"本机路径/代理"是文档在教人不要提交，属于说明文字
DOC_FILES = {
    "98_环境配置/README.md", "98_环境配置/check_secrets.py", "CONTRIBUTING.md",
    "概率机器学习导论.md", ".gitignore",
}

# 只扫描这些扩展名的文本（避免扫二进制和大 ipynb）
TEXT_SUFFIXES = {".md", ".py", ".json", ".toml", ".yaml", ".yml", ".ini", ".cfg", ".txt", ".gitignore", ".gitattributes"}
SKIP_DIRS = FORBIDDEN_DIRS | {"node_modules", ".obsidian/cache"}


def iter_files():
    for cur, dirs, files in os.walk(ROOT):
        rel_dir = Path(cur).relative_to(ROOT)
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS and not (rel_dir == Path(".") and d == ".git")]
        for f in files:
            yield Path(cur) / f, (Path(cur) / f).relative_to(ROOT)


def main() -> int:
    problems: list[str] = []
    skipped: list[str] = []

    print(f"扫描目录: {ROOT}\n")

    # --- 检查 1：文件名与目录 ---
    print("[1/3] 检查敏感文件 / 目录名 ...")
    for full, rel in iter_files():
        parts = rel.parts
        if any(p in FORBIDDEN_DIRS for p in parts):
            skipped.append(str(rel))
            continue
        name = rel.name
        if name in FORBIDDEN_NAMES or rel.suffix.lower() in FORBIDDEN_SUFFIXES:
            problems.append(f"敏感文件: {rel}")
        if name.lower() in {"hosts.yml", ".gitconfig"}:
            problems.append(f"凭据/配置文件: {rel}")

    # --- 检查 2：文本内容 ---
    print("[2/3] 检查文本中的敏感模式 ...")
    for full, rel in iter_files():
        if rel.as_posix() == "98_环境配置/check_secrets.py":
            continue  # 脚本自身含正则模式，跳过
        if rel.suffix.lower() not in TEXT_SUFFIXES and rel.name not in {".gitignore", ".gitattributes"}:
            continue
        try:
            text = full.read_text(encoding="utf-8")
        except (UnicodeDecodeError, OSError):
            continue
        rel_str = rel.as_posix()
        for label, pat, desc in PATTERNS:
            for m in pat.finditer(text):
                line_no = text[: m.start()].count("\n") + 1
                line = text.splitlines()[line_no - 1].strip()
                # 文档中的"示例/教学"文字，降级为提示而非错误
                if rel_str in DOC_FILES and ("127.0.0.1:7890" in line or "\\Users\\" in line or "F:\\Product\\" in line or "E:\\code\\" in line):
                    continue
                problems.append(f"{rel_str}:{line_no} [{label}] {desc}: {line[:120]}")

    # --- 检查 3：git 暂存区 ---
    print("[3/3] 检查 git 暂存区 ...")
    git_dir = ROOT / ".git"
    if git_dir.exists():
        try:
            out = subprocess.run(
                ["git", "diff", "--cached", "--name-only", "--diff-filter=ACMR"],
                cwd=ROOT, capture_output=True, text=True, check=True,
            ).stdout
            staged = [x for x in out.splitlines() if x.strip()]
            for s in staged:
                p = Path(s)
                if p.name in FORBIDDEN_NAMES or p.suffix.lower() in FORBIDDEN_SUFFIXES or any(x in FORBIDDEN_DIRS for x in p.parts):
                    problems.append(f"暂存区含敏感文件: {s}")
                if s == ".obsidian/workspace.json" or s == ".obsidian/workspace-mobile.json":
                    problems.append(f"暂存区含个人状态: {s}")
            print(f"  暂存区文件数: {len(staged)}")
        except subprocess.CalledProcessError as e:
            problems.append(f"git 暂存区读取失败: {e.stderr.strip()}")
    else:
        print("  仓库尚未 git init，跳过")

    # --- 输出 ---
    print("\n" + "=" * 60)
    if skipped:
        print(f"已跳过的目录（不会入库，属正常）: {len(skipped)} 个")
        for s in skipped[:8]:
            print("  -", s)
        if len(skipped) > 8:
            print(f"  ... 另有 {len(skipped)-8} 个")
        print()
    if problems:
        # 区分：真密钥/凭据（高危） vs 本机路径/代理（提示）
        high = [p for p in problems if any(k in p for k in [
            "GitHub token", "OpenAI key", "AWS", "Slack", "私钥", "URL 里嵌",
            "授权头", "密码赋值", "敏感文件", "凭据/配置", "暂存区",
        ])]
        tips = [p for p in problems if p not in high]
        if high:
            print(f"发现 {len(high)} 处高危问题，上传前必须处理：\n")
            for p in high:
                print("  ✗", p)
        if tips:
            print(f"另有 {len(tips)} 处路径 / 代理提示（不是密钥，但建议改成占位符或相对路径）：\n")
            for p in tips:
                print("  !", p)
        print()
        print("处理建议：")
        print("  - 密钥/凭据文件：移到仓库外，或加进 .gitignore")
        print("  - 文本里的 token/密码：删除并轮换（已泄露的密钥要作废重发）")
        print("  - 本机路径/代理：改成相对路径或从文档里删掉具体地址")
        print("  - 暂存区误加：git restore --staged <文件>，并确认 .gitignore 已覆盖")
        return 1
    print("✓ 未发现敏感信息，可以上传。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
