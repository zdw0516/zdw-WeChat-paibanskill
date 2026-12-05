#!/usr/bin/env python3
"""
图片存在性校验：检查 HTML 中所有本地图片路径是否真实存在。

用法: python3 check_images.py <article.html> [--asset-dir DIR]... [--url-prefix PREFIX]...
输出: PASS 或 FAIL + 缺失图片列表
"""

import sys
import re
import os
import html as html_mod


def extract_images(html_content, use_local_path=True):
    """从 HTML 中提取 img 与 CSS background-image 的图片路径。"""
    values = []
    for match in re.finditer(r'<img[^>]+(?:src|data-src)="([^"]+)"', html_content, re.IGNORECASE):
        values.append(match.group(1))
    for match in re.finditer(r'url\(\s*([^)]+?)\s*\)', html_content, re.IGNORECASE):
        values.append(html_mod.unescape(match.group(1)).strip().strip('"\''))
    seen = set()
    result = []
    for value in values:
        value = html_mod.unescape(value)
        if value in seen:
            continue
        seen.add(value)
        result.append(value)
    return result


def resolve_image(img_src, asset_dirs, url_prefixes=None):
    """在所有 asset 目录中查找图片，返回绝对路径或 None"""
    if re.match(r'^https?://', img_src) or img_src.startswith('data:'):
        return img_src

    if os.path.isabs(img_src) and os.path.exists(img_src):
        return img_src

    candidates = [img_src]
    for prefix in url_prefixes or []:
        normalized = prefix.strip('/') + '/'
        if img_src.startswith(normalized):
            candidates.append(img_src[len(normalized):])
    for d in asset_dirs:
        for candidate in candidates:
            p = os.path.join(d, candidate)
            if os.path.exists(p):
                return os.path.abspath(p)

    return None


def main():
    if len(sys.argv) < 2:
        print("用法: python3 check_images.py <article.html> [--asset-dir DIR]... [--url-prefix PREFIX]...")
        sys.exit(1)

    html_path = sys.argv[1]
    asset_dirs = []
    url_prefixes = []
    args = sys.argv[2:]
    index = 0
    while index < len(args):
        if args[index] == '--asset-dir' and index + 1 < len(args):
            asset_dirs.append(args[index + 1])
            index += 2
        elif args[index] == '--url-prefix' and index + 1 < len(args):
            url_prefixes.append(args[index + 1])
            index += 2
        else:
            index += 1

    html_dir = os.path.dirname(os.path.abspath(html_path))
    if html_dir not in asset_dirs:
        asset_dirs.append(html_dir)

    with open(html_path, 'r', encoding='utf-8') as f:
        content = f.read()

    img_paths = extract_images(content, use_local_path=True)
    if not img_paths:
        img_paths = extract_images(content, use_local_path=False)

    if not img_paths:
        print("PASS")
        print("未找到图片")
        sys.exit(0)

    missing = []
    found = []
    for p in img_paths:
        resolved = resolve_image(p, asset_dirs, url_prefixes)
        if resolved:
            found.append((p, resolved))
        else:
            missing.append(p)

    if not missing:
        print(f"PASS")
        print(f"共 {len(found)} 张图片，全部存在")
    else:
        print(f"FAIL")
        print(f"共 {len(img_paths)} 张图片，缺失 {len(missing)} 张")
        print("---")
        for m in missing:
            print(f"  缺失: {m}")

    sys.exit(0 if not missing else 1)


if __name__ == '__main__':
    main()
