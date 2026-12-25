#!/usr/bin/env python3
"""Validate the portable Agent Plugin + Claude manifests + MCP configs and build upload ZIPs."""

from __future__ import annotations

import argparse
import json
import re
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST_PATH = ROOT / "plugin.json"
MCP_PATH = ROOT / "mcp.json"
CLAUDE_MANIFEST_PATH = ROOT / ".claude-plugin" / "plugin.json"
CLAUDE_MCP_PATH = ROOT / ".mcp.json"
SKILLS_DIR = ROOT / "skills"
CLAUDE_SKILLS_DIR = ROOT / "claude-plugin" / "skills"
MCP_SERVER_DIST = ROOT / "mcp-server" / "dist"
DIST_DIR = ROOT / "dist"

ALLOWED_TOP_LEVEL_KEYS = {
    "$schema",
    "name",
    "version",
    "description",
    "author",
    "homepage",
    "repository",
    "license",
    "keywords",
    "extensions",
}
ALLOWED_AUTHOR_KEYS = {"name", "email", "url"}
NAME_RE = re.compile(r"^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$")
HEX_COLOR_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")
MD_LINK_RE = re.compile(r"\]\((\./[^)]+)\)")
# Claude's directory check blocks updates to skill text that contains these.
CLAUDE_BLOCKED_RE = re.compile(r"^\s*(?:```|~~~)|https?://|\bwww\.", re.MULTILINE)


def fail(errors: list[str]) -> None:
    print("Validation FAILED:")
    for err in errors:
        print(f"  - {err}")
    sys.exit(1)


def parse_frontmatter(text: str) -> dict[str, str]:
    if not text.startswith("---\n"):
        return {}
    end = text.find("\n---\n", 4)
    if end == -1:
        return {}
    block = text[4:end]
    result: dict[str, str] = {}
    for line in block.splitlines():
        if ":" in line and not line.startswith(" "):
            k, v = line.split(":", 1)
            result[k.strip()] = v.strip().strip('"').strip("'")
    return result


def validate() -> dict:
    errors: list[str] = []

    if not MANIFEST_PATH.is_file():
        fail(["Missing root plugin.json"])

    try:
        manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        fail([f"Invalid JSON in plugin.json: {exc}"])

    if not isinstance(manifest, dict):
        fail(["plugin.json root must be a JSON object"])

    # Agent Plugins 1.0.0 closed schema checks
    unknown_keys = set(manifest.keys()) - ALLOWED_TOP_LEVEL_KEYS
    if unknown_keys:
        errors.append(f"Disallowed top-level keys in plugin.json: {sorted(unknown_keys)}")

    expected_schema = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json"
    if manifest.get("$schema") != expected_schema:
        errors.append(f"$schema must be {expected_schema!r}")

    name = manifest.get("name", "")
    if not isinstance(name, str) or not (1 <= len(name) <= 64) or not NAME_RE.match(name):
        errors.append(f"Invalid plugin name: {name!r}")

    if "author" in manifest:
        author = manifest["author"]
        if not isinstance(author, dict):
            errors.append("author must be an object")
        else:
            extra_author = set(author.keys()) - ALLOWED_AUTHOR_KEYS
            if extra_author:
                errors.append(f"Disallowed author keys: {sorted(extra_author)}")

    # OpenAI listing metadata checks
    openai_ext = manifest.get("extensions", {}).get("com.openai", {})
    interface = openai_ext.get("interface", {})
    if not interface:
        errors.append("Missing extensions['com.openai'].interface")
    else:
        display_name = interface.get("displayName", "")
        if not display_name or len(display_name) > 30:
            errors.append(f"interface.displayName must be 1..30 chars (got {len(display_name)})")

        short_desc = interface.get("shortDescription", "")
        if not short_desc or len(short_desc) > 30:
            errors.append(f"interface.shortDescription must be 1..30 chars (got {len(short_desc)})")

        long_desc = interface.get("longDescription", "")
        if not long_desc or len(long_desc) > 4000:
            errors.append(f"interface.longDescription must be 1..4000 chars (got {len(long_desc)})")

        dev_name = interface.get("developerName", "")
        if not dev_name or len(dev_name) > 80:
            errors.append(f"interface.developerName must be 1..80 chars (got {len(dev_name)})")

        if not interface.get("category"):
            errors.append("interface.category is required")

        prompts = interface.get("defaultPrompt", [])
        if isinstance(prompts, str):
            prompts = [prompts]
        if len(prompts) > 3:
            errors.append(f"interface.defaultPrompt allows at most 3 prompts (got {len(prompts)})")
        if len(set(prompts)) != len(prompts):
            errors.append("interface.defaultPrompt entries must be unique")
        for idx, p in enumerate(prompts):
            if len(p) > 128:
                errors.append(f"defaultPrompt[{idx}] exceeds 128 chars ({len(p)})")
            if "@" in p:
                errors.append(f"defaultPrompt[{idx}] must omit @mentions: {p!r}")

        for color_key in ("brandColor", "brandColorDark"):
            if color_key in interface and not HEX_COLOR_RE.match(interface[color_key]):
                errors.append(f"interface.{color_key} must be #RRGGBB")

        for icon_key in ("composerIcon", "composerIconDark", "logo", "logoDark"):
            rel = interface.get(icon_key)
            if rel:
                if not rel.startswith("./"):
                    errors.append(f"interface.{icon_key} must start with './': {rel!r}")
                elif not (ROOT / rel).is_file():
                    errors.append(f"interface.{icon_key} file not found: {rel}")

    # Root mcp.json validation
    if MCP_PATH.is_file():
        try:
            mcp_cfg = json.loads(MCP_PATH.read_text(encoding="utf-8"))
            if mcp_cfg.get("$schema") != "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json":
                errors.append("mcp.json $schema must be Agent Plugins 1.0.0 mcp.schema.json")
            if not isinstance(mcp_cfg.get("mcpServers"), dict) or not mcp_cfg["mcpServers"]:
                errors.append("mcp.json must declare at least one server in mcpServers")
        except json.JSONDecodeError as exc:
            errors.append(f"Invalid JSON in mcp.json: {exc}")

    # Claude plugin manifest validation
    if CLAUDE_MANIFEST_PATH.is_file():
        try:
            claude_cfg = json.loads(CLAUDE_MANIFEST_PATH.read_text(encoding="utf-8"))
            if claude_cfg.get("name") != name:
                errors.append(".claude-plugin/plugin.json name should match root plugin.json name")
        except json.JSONDecodeError as exc:
            errors.append(f"Invalid JSON in .claude-plugin/plugin.json: {exc}")

    if CLAUDE_MCP_PATH.is_file():
        try:
            json.loads(CLAUDE_MCP_PATH.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            errors.append(f"Invalid JSON in .mcp.json: {exc}")

    # MCP server build artifacts check
    for dist_file in ("stdio.js", "http.js"):
        if not (MCP_SERVER_DIST / dist_file).is_file():
            errors.append(
                f"Missing compiled MCP server file mcp-server/dist/{dist_file} (run `cd mcp-server && npm run build`)"
            )

    # Skills checks
    if not SKILLS_DIR.is_dir():
        errors.append("Missing skills/ directory")
    else:
        skill_dirs = sorted(p for p in SKILLS_DIR.iterdir() if p.is_dir() and not p.name.startswith("."))
        if not skill_dirs:
            errors.append("skills/ contains no skill subdirectories")
        for sdir in skill_dirs:
            skill_md = sdir / "SKILL.md"
            if not skill_md.is_file():
                errors.append(f"Missing SKILL.md in {sdir.relative_to(ROOT)}")
                continue
            text = skill_md.read_text(encoding="utf-8")
            fm = parse_frontmatter(text)
            if fm.get("name") != sdir.name:
                errors.append(
                    f"{skill_md.relative_to(ROOT)}: frontmatter name {fm.get('name')!r} must match directory name {sdir.name!r}"
                )
            if not fm.get("description"):
                errors.append(f"{skill_md.relative_to(ROOT)}: missing frontmatter description")
            for link in MD_LINK_RE.findall(text):
                target = (sdir / link).resolve()
                if not target.is_file():
                    errors.append(f"{skill_md.relative_to(ROOT)}: broken relative link {link}")

    # Claude directory package checks
    def skill_files(base: Path) -> set[str]:
        return {
            p.relative_to(base).as_posix()
            for p in base.rglob("*")
            if p.is_file() and p.name != ".DS_Store"
        }

    for rel in sorted(skill_files(SKILLS_DIR) ^ skill_files(CLAUDE_SKILLS_DIR)):
        errors.append(f"{rel} must exist in both skills/ and claude-plugin/skills/")
    for path in sorted(CLAUDE_SKILLS_DIR.rglob("*.md")):
        text = path.read_text(encoding="utf-8")
        for match in CLAUDE_BLOCKED_RE.finditer(text):
            line = text.count("\n", 0, match.end()) + 1
            errors.append(
                f"{path.relative_to(ROOT)}:{line}: use prose or a table instead of a code block or web address"
            )

    if errors:
        fail(errors)

    print("Validation PASSED:")
    print(f"  Plugin:  {manifest['name']} v{manifest.get('version', '0.0.0')}")
    print(f"  Display: {interface['displayName']!r} ({len(interface['displayName'])}/30 chars)")
    print(f"  Short:   {interface['shortDescription']!r} ({len(interface['shortDescription'])}/30 chars)")
    print(f"  Skills:  {', '.join(p.name for p in sorted(SKILLS_DIR.iterdir()) if p.is_dir())}")
    print("  MCP:     local stdio (mcp.json + .mcp.json) + remote Streamable HTTP ready")
    return manifest


def build_zip(manifest: dict, mode: str, mcp_url: str | None) -> Path:
    DIST_DIR.mkdir(parents=True, exist_ok=True)
    suffix = "chatgpt-remote" if mode == "remote" else "skills-only"
    zip_path = DIST_DIR / f"{manifest['name']}-{suffix}.zip"

    include_files: list[Path] = [MANIFEST_PATH]
    for folder in ("assets", "skills"):
        base = ROOT / folder
        if base.is_dir():
            for path in sorted(base.rglob("*")):
                if path.is_file() and path.name != ".DS_Store":
                    include_files.append(path)

    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for file_path in include_files:
            arcname = file_path.relative_to(ROOT).as_posix()
            zf.write(file_path, arcname)

        if mode == "remote":
            if not mcp_url or not mcp_url.startswith("https://"):
                fail(["--mode remote requires --mcp-url starting with https://"])
            remote_mcp = {
                "$schema": "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json",
                "mcpServers": {
                    manifest["name"]: {
                        "type": "streamable-http",
                        "url": mcp_url,
                        "extensions": {
                            "com.openai": {
                                "auth": {"type": "none"}
                            }
                        },
                    }
                },
            }
            zf.writestr("mcp.json", json.dumps(remote_mcp, indent=2) + "\n")

    count = len(include_files) + (1 if mode == "remote" else 0)
    print(f"Built ZIP: {zip_path} ({count} files, {zip_path.stat().st_size:,} bytes)")
    return zip_path


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Validate and package three-pass-research plugin.")
    parser.add_argument(
        "--mode",
        choices=["skills-only", "remote"],
        default="skills-only",
        help="skills-only builds a skills-only ZIP; remote injects a Streamable HTTP mcp.json for ChatGPT public submission.",
    )
    parser.add_argument(
        "--mcp-url",
        default=None,
        help="Public HTTPS MCP endpoint URL (required when --mode remote), e.g. https://your-host.onrender.com/mcp",
    )
    args = parser.parse_args()
    manifest_data = validate()
    build_zip(manifest_data, args.mode, args.mcp_url)
