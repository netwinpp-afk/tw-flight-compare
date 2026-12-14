#!/usr/bin/env python3
"""Build self-contained standalone HTML artifact and zero-cost static/repo deploy bundles."""

import argparse
import json
import re
import subprocess
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
EXPORT_DIR = ROOT / "export"
DEFAULT_ARTIFACT_PATH = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/"
    "68af0baf-c5a5-4427-adc5-01a1e8fd0bb4/flight_compare_prototype.html"
)

README_TXT = """============================================================
旅伴機票手帳｜台灣出發直飛全球 81 航點 × 五大旅行社比價
零費用公開發布指南（純靜態 HTML，無任何後端或 API 費用）
============================================================

這個資料夾（與 tw-flight-compare-deploy.zip）內含完整單一獨立網頁 `index.html`
（已內嵌 CSS 樣式、SVG 手繪插畫、85 座機場與 147 班直飛航線完整資料）。

只要將此檔免費部署至任一靜態網站託管服務，知道公開連結的人就能直接開啟並分享特定篩選網址：

【方法一：Netlify Drop（最快約 10 秒・免寫程式・免設專案）】
1. 打開 https://app.netlify.com/drop
2. 將 `export/` 資料夾（或裡面的 `index.html`）直接拖曳進瀏覽器視窗
3. 等待數秒上傳完成，即會自動產生 `https://隨機名稱.netlify.app` 公開連結
   （登入免費 Netlify 帳號可保留連結永久有效與自訂子網域）

【方法二：Cloudflare Pages Direct Upload（永久免費・不限流量）】
1. 登入 Cloudflare Dashboard -> Workers & Pages -> Create -> Pages -> Upload assets
2. 輸入專案名稱，直接上傳 `tw-flight-compare-deploy.zip` 或 `export/` 資料夾
3. 完成後即可獲得全球 CDN 加速的 `https://專案名.pages.dev` 公開網址

【方法三：GitHub Pages + Actions 自動更新（推薦・每日免費自動更新）】
1. 將專案推送至 GitHub Repository（或解壓 `tw-flight-compare-github-repo.zip` 上傳）
2. 於 Settings -> Pages 將 Source 設為 `GitHub Actions`
3. 每日台灣時間 09:00 自動執行機票更新與部署；如需設定免費 API Key 請見 README.md
"""

REPO_ARCHIVE_FILES = [
    "index.html",
    "app.js",
    "build_export.py",
    "README.md",
    ".nojekyll",
    ".gitignore",
    ".github/workflows/auto-update-and-deploy.yml",
    "assets/styles.css",
    "assets/illustrations.js",
    "data/flights_data.json",
    "data/sources_report.md",
    "data/sources_long_haul.md",
    "data/templates/deals_template.csv",
    "data/templates/promos_template.csv",
    "scripts/validate_data.py",
    "scripts/update_flights.py",
    "scripts/test_update_flights.py",
    "export/index.html",
    "export/README.txt",
]


def build(artifact_out: Path | None = None):
    idx_html = (ROOT / "index.html").read_text(encoding="utf-8")
    styles_css = (ROOT / "assets" / "styles.css").read_text(encoding="utf-8")
    illust_js = (ROOT / "assets" / "illustrations.js").read_text(encoding="utf-8")
    app_js = (ROOT / "app.js").read_text(encoding="utf-8")
    data_obj = json.loads((ROOT / "data" / "flights_data.json").read_text(encoding="utf-8"))

    # Escape '</' inside JSON so HTML parser never terminates inline <script>
    safe_json = json.dumps(data_obj, ensure_ascii=False).replace("</", "<\\/")

    out_html, n_css = re.subn(
        r'<link\s+rel=["\']stylesheet["\']\s+href=["\']\./assets/styles\.css["\']\s*>',
        lambda _m: f"<style>\n{styles_css}\n  </style>",
        idx_html,
        count=1,
        flags=re.I,
    )
    if n_css != 1:
        raise RuntimeError(f"Expected 1 stylesheet tag replacement, got {n_css}")

    bundle_scripts = (
        f"<script>\n{illust_js}\n  </script>\n"
        f"  <script>\nwindow.EMBEDDED_FLIGHT_DATA = {safe_json};\n  </script>\n"
        f"  <script>\n{app_js}\n  </script>"
    )

    out_html, n_js = re.subn(
        r'<script\s+src=["\']\./assets/illustrations\.js["\']>\s*</script>\s*'
        r'<script\s+src=["\']\./app\.js["\']>\s*</script>',
        lambda _m: bundle_scripts,
        out_html,
        count=1,
        flags=re.I,
    )
    if n_js != 1:
        raise RuntimeError(f"Expected 1 scripts block replacement, got {n_js}")

    ext_scripts = re.findall(r'<script[^>]+src\s*=\s*["\']([^"\']+)["\']', out_html, re.I)
    ext_links = re.findall(r'<link[^>]+href\s*=\s*["\']([^"\']+)["\']', out_html, re.I)
    if ext_scripts or ext_links:
        raise RuntimeError(f"Unexpected external refs: scripts={ext_scripts}, links={ext_links}")

    script_blocks = re.findall(r"<script>(.*?)</script>", out_html, flags=re.S)
    if len(script_blocks) != 3:
        raise RuntimeError(f"Expected 3 inline script blocks, got {len(script_blocks)}")
    for idx, code in enumerate(script_blocks):
        with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8") as tf:
            tf.write(code)
            tf.flush()
            proc = subprocess.run(["node", "--check", tf.name], capture_output=True, text=True)
            if proc.returncode != 0:
                raise RuntimeError(f"node --check failed on script block #{idx}: {proc.stderr}")

    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    export_index = EXPORT_DIR / "index.html"
    export_readme = EXPORT_DIR / "README.txt"
    export_zip = EXPORT_DIR / "tw-flight-compare-deploy.zip"
    repo_zip = EXPORT_DIR / "tw-flight-compare-github-repo.zip"

    export_index.write_text(out_html, encoding="utf-8")
    export_readme.write_text(README_TXT, encoding="utf-8")

    target_artifact = artifact_out
    if target_artifact is None and DEFAULT_ARTIFACT_PATH.parent.exists():
        target_artifact = DEFAULT_ARTIFACT_PATH
    if target_artifact is not None:
        target_artifact.parent.mkdir(parents=True, exist_ok=True)
        target_artifact.write_text(out_html, encoding="utf-8")
        print(f"Built standalone HTML: {target_artifact.stat().st_size:,} bytes -> {target_artifact}")

    with zipfile.ZipFile(export_zip, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.write(export_index, arcname="index.html")
        zf.write(export_readme, arcname="README.txt")

    if all((ROOT / rel).exists() for rel in REPO_ARCHIVE_FILES):
        with zipfile.ZipFile(repo_zip, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for rel in REPO_ARCHIVE_FILES:
                zf.write(ROOT / rel, arcname=rel)
            if (ROOT / "data" / "update_state.json").exists():
                zf.write(ROOT / "data" / "update_state.json", arcname="data/update_state.json")
        print(f"Packaged repo zip:     {repo_zip.stat().st_size:,} bytes -> {repo_zip}")

    print(f"Exported index.html:   {export_index.stat().st_size:,} bytes -> {export_index}")
    print(f"Packaged deploy zip:   {export_zip.stat().st_size:,} bytes -> {export_zip}")


def main():
    parser = argparse.ArgumentParser(description="Build standalone HTML and export bundles.")
    parser.add_argument("--artifact-out", type=Path, default=None, help="Optional output path for standalone artifact.")
    args = parser.parse_args()
    build(artifact_out=args.artifact_out)


if __name__ == "__main__":
    main()
