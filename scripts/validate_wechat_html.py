#!/usr/bin/env python3
"""
微信 HTML 兼容性校验。

用法: python3 validate_wechat_html.py <article.html>
输出: PASS 或 FAIL + 违规详情
"""

import sys
import re
from html.parser import HTMLParser

TAG_BLACKLIST = [
    r'<!DOCTYPE', r'<html', r'<head', r'<body',
    r'<style', r'<link', r'<script',
    r'<form', r'<input', r'<button', r'<select', r'<textarea',
    r'<iframe', r'<audio', r'<video', r'<object', r'<embed',
    r'<foreignObject',
    r'<!--', r'-->',
    r'<svg', r'</svg',
    r'<ul', r'</ul', r'<ol', r'</ol', r'<li', r'</li',
]

CSS_BLACKLIST = [
    (r'position\s*:\s*fixed', 'position: fixed'),
    (r'position\s*:\s*sticky', 'position: sticky'),
    (r'float\s*:', 'float'),
    (r'clear\s*:', 'clear'),
    (r'z-index\s*:', 'z-index'),
    (r'filter\s*:', 'filter'),
    (r'columns\s*:', 'columns'),
    (r'@font-face', '@font-face'),
    (r'margin-[a-z]+\s*:\s*-[3-9]\d', '负 margin (≥30px)'),
    (r'margin-[a-z]+\s*:\s*-\d{3,}', '负 margin (≥100px)'),
]

def background_checks(content):
    """正文禁止任何背景声明，避免手机端接缝与夜间模式色块。"""
    violations = []
    style_pattern = re.compile(r'style="([^"]*)"', re.IGNORECASE)
    bg_decl = re.compile(r'(?:^|;)\s*(background(?:-color)?)\s*:', re.IGNORECASE)
    for m in style_pattern.finditer(content):
        style_val = m.group(1)
        for bm in bg_decl.finditer(style_val):
            line_num = content[:m.start()].count('\n') + 1
            violations.append(
                f"[背景] 第{line_num}行: 正文禁止 {bm.group(1)}，请改用边框、线条或留白")
    return violations


def typography_checks(content):
    """Static checks are not a substitute for checking the actual clipboard/editor."""
    class Check(HTMLParser):
        def __init__(self):
            super().__init__()
            self.errors, self.warnings = [], []
        def handle_starttag(self, tag, attrs):
            values = dict(attrs)
            style = values.get('style', '')
            css = dict((k.strip().lower(), v.strip().lower()) for k, sep, v in
                       (part.partition(':') for part in style.split(';')) if sep)
            loc = f'第{self.getpos()[0]}行 <{tag}>'
            if any(name not in ('style', 'hidden', 'itemscope') and value is None for name, value in attrs):
                self.warnings.append(f'[结构] {loc}: 检查属性引号是否被 font-family 中的引号截断')
            align = css.get('text-align')
            if tag == 'h1':
                self.errors.append(f'[排版] {loc}: 正文禁止 H1，请从 H2 开始')
            if align and align not in ('left', 'right', 'center'):
                self.errors.append(f'[排版] {loc}: text-align:{align}，请显式使用 left/right/center')
            indent = css.get('text-indent')
            if indent and not re.fullmatch(r'0(?:px|em|rem|%)?', indent):
                self.errors.append(f'[排版] {loc}: text-indent:{indent}，正文必须左对齐且不缩进')
            if tag in ('th', 'td'):
                if 'border-left' in css or 'border-right' in css:
                    self.errors.append(f'[表格] {loc}: 表格禁止竖线')
                if re.search(r'(?:^|;)border\s*:', style, re.IGNORECASE):
                    self.errors.append(f'[表格] {loc}: 禁止 border 简写，请使用单条边框')
                if tag == 'th':
                    if not css.get('border-top') or not css.get('border-bottom'):
                        self.errors.append(f'[表格] {loc}: 表头必须保留顶线与下线')
                    if css.get('font-weight') != '600':
                        self.errors.append(f'[表格] {loc}: 表头字重必须为 600')
                elif css.get('border-top'):
                    self.errors.append(f'[表格] {loc}: 表头下线与首行底线重复，请只保留一条')
                elif not css.get('border-bottom'):
                    self.errors.append(f'[表格] {loc}: 每行必须有底线')
            font = re.fullmatch(r'([0-9.]+)px', css.get('font-size', ''))
            line = re.fullmatch(r'([0-9.]+)(px|em|%)?', css.get('line-height', ''))
            if font and line:
                f, h, unit = float(font[1]), float(line[1]), line[2]
                height = h if unit == 'px' else f*h/100 if unit == '%' else f*h
                if height < f and tag in ('p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote'):
                    self.errors.append(f'[排版] {loc}: line-height {height:g}px 小于 font-size {f:g}px')
                if unit is None:
                    self.warnings.append(f'[复制] {loc}: 无单位行高，建议改为显式 px，并校验剪贴板 HTML')
            if tag in ('p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6') and not align:
                self.warnings.append(f'[复制] {loc}: 缺少显式 text-align，复制前需固化对齐值')
    parser = Check()
    parser.feed(content)
    return parser.errors, parser.warnings


def main():
    if len(sys.argv) < 2:
        print("用法: python3 validate_wechat_html.py <article.html>")
        sys.exit(1)

    html_path = sys.argv[1]
    with open(html_path, 'r', encoding='utf-8') as f:
        content = f.read()

    violations, copy_warnings = typography_checks(content)
    violations.extend(background_checks(content))

    for pattern in TAG_BLACKLIST:
        matches = re.finditer(pattern, content, re.IGNORECASE)
        for m in matches:
            line_num = content[:m.start()].count('\n') + 1
            violations.append(f"[标签] 第{line_num}行: {m.group()[:40]}")

    svg_data_uri = re.finditer(r'data:image/svg\+xml', content, re.IGNORECASE)
    for m in svg_data_uri:
        line_num = content[:m.start()].count('\n') + 1
        violations.append(f"[SVG] 第{line_num}行: base64 SVG（公众号不兼容，请转 PNG）")

    style_pattern = re.compile(r'style="([^"]*)"', re.IGNORECASE)
    for m in style_pattern.finditer(content):
        style_val = m.group(1)
        line_num = content[:m.start()].count('\n') + 1
        for css_pattern, desc in CSS_BLACKLIST:
            if re.search(css_pattern, style_val, re.IGNORECASE):
                violations.append(f"[CSS] 第{line_num}行: {desc}")
                break

    if not violations:
        print("PASS")
        print(f"文件大小: {len(content)} bytes")
    else:
        print("FAIL")
        print(f"违规数: {len(violations)}")
        print("---")
        for v in violations[:50]:
            print(v)
        if len(violations) > 50:
            print(f"... 还有 {len(violations) - 50} 条")

    if copy_warnings:
        print(f"复制兼容提示 {len(copy_warnings)} 条（需结合剪贴板检查）")
        for warning in copy_warnings[:30]:
            print(warning)


    sys.exit(0 if not violations else 1)


if __name__ == '__main__':
    main()
