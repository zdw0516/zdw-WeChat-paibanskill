#!/usr/bin/env node
const assert = require('assert');
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { PRESETS } = require('./presets/index');

const FIXTURE = `# 第一章：迁入模板测试

这是一段包含 **加粗**、*斜体*、\`行内代码\` 和 ==高亮== 的正文。

## 二级标题

### 三级标题

## 最危险的人，是还没收到邮件的人

## 他说：“先活下去。”然后呢，再谈增长

> 这是一段引用。

- 第一个列表项
- 第二个列表项

1. 第一步
2. 第二步

| 字段 | 内容 |
|---|---|
| English | UK VAT registered business |
| 中文 | 本土企业 |

\`\`\`js
const answer = 42;
\`\`\`

![测试图片](fixture.png)

---

最后一段正文。`;

const IMAGE_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

function runPython(scriptName, args, name) {
  const result = spawnSync('python3', [path.join(__dirname, scriptName), ...args], { encoding: 'utf8' });
  assert.strictEqual(result.status, 0, `${name}\n${result.stdout}\n${result.stderr}`);
  return result.stdout;
}

function assertSemanticMatch(md, html, outputRoot, name) {
  const mdPath = path.join(outputRoot, `${name}.md`);
  const htmlPath = path.join(outputRoot, `${name}.html`);
  fs.writeFileSync(mdPath, md);
  fs.writeFileSync(htmlPath, html);
  const result = spawnSync('python3', [path.join(__dirname, 'compare_visible_text.py'), mdPath, htmlPath], { encoding: 'utf8' });
  assert.strictEqual(result.status, 0, `${name}: semantic mismatch\n${result.stdout}\n${result.stderr}`);
}

function imageSources(html) {
  return [...html.matchAll(/<img\b[^>]*\ssrc="([^"]+)"/g)].map(match => match[1]);
}

function assertPreviewImagesExist(html, outputRoot) {
  for (const src of imageSources(html)) {
    if (/^(https?:|data:)/.test(src)) continue;
    const file = path.isAbsolute(src) ? src : path.join(outputRoot, src);
    assert(fs.existsSync(file), `missing preview image: ${file}`);
  }
}

async function main() {
  const { renderWestudio, listWestudioTemplates } = await import('./westudio/render.mjs');
  const westudioPresets = Object.values(PRESETS).filter(preset => preset.engine === 'westudio');
  const templates = listWestudioTemplates();
  const ids = westudioPresets.map(preset => preset.id).sort();
  const templateIds = templates.map(template => template.id).sort();

  assert.strictEqual(new Set(ids).size, ids.length, 'westudio preset IDs are not unique');
  assert.deepStrictEqual(templateIds, ids, 'preset manifest and westudio template registry differ');
  const templatesById = new Map(templates.map(template => [template.id, template]));
  for (const id of ids) {
    assert.deepStrictEqual(
      PRESETS[id].suitableFor,
      templatesById.get(id).suitableFor,
      `${id}: suitableFor metadata must come from the template`,
    );
  }

  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ryan-westudio-test-'));
  try {
    fs.writeFileSync(path.join(tempRoot, 'fixture.png'), IMAGE_BYTES);
    for (const id of ids) {
      const outputRoot = path.join(tempRoot, id);
      fs.mkdirSync(outputRoot, { recursive: true });
      const options = { assetDirs: [tempRoot], headingOffset: 0, title: '迁入模板测试' };
      const publishHtml = renderWestudio(FIXTURE, id, { ...options, useLocalImgPath: false });
      const previewHtml = renderWestudio(FIXTURE, id, { ...options, useLocalImgPath: true });

      assert(publishHtml.length > 500, `${id}: publish HTML unexpectedly short`);
      assert(previewHtml.length > 500, `${id}: preview HTML unexpectedly short`);
      assert(!publishHtml.includes('第一章：迁入模板测试'), `${id}: document title leaked into article body`);
      assert(/最危险的人，<br\s*\/?>是还没收到邮件的人/.test(publishHtml), `${id}: long heading was not broken at punctuation`);
      assert(/先活下去。”<br\s*\/?>然后呢/.test(publishHtml), `${id}: closing quote must stay with the first heading line`);
      assert(!/<p[^>]*line-height:1em[^>]*>\s*<br\b/i.test(publishHtml), `${id}: blank paragraph spacing still present`);
      const highlightStyle = publishHtml.match(/<span style="([^"]*)">高亮<\/span>/)?.[1] || '';
      assert(/color:/i.test(highlightStyle), `${id}: highlight has no text color`);
      assert(!/background/i.test(highlightStyle), `${id}: highlight must not use a background`);
      const expectedHighlightWeight = id === 'ink-chapter' ? '600' : 'inherit';
      assert(new RegExp(`font-weight:${expectedHighlightWeight}`, 'i').test(highlightStyle), `${id}: highlight weight mismatch`);
      if (id === 'ink-chapter') {
        assert(/color:#a33a2e/i.test(highlightStyle), 'ink-chapter: highlight color mismatch');
      }
      assert(publishHtml.includes('max-width:100%'), `${id}: missing mobile width guard`);
      assert(publishHtml.includes('overflow-wrap:break-word'), `${id}: missing mixed-language wrapping guard`);
      assert(!/background(?:-color)?\s*:/i.test(publishHtml), `${id}: article HTML must not contain background declarations`);
      assert(/padding-left:16px/i.test(publishHtml) && /padding-right:16px/i.test(publishHtml), `${id}: missing 16px content gutters`);
      assert(!/style="&quot;(?:PingFang|Optima|Times New Roman)/.test(publishHtml), `${id}: font-family declaration is missing its property name`);
      const captionStyle = publishHtml.match(/<p style="([^"]*)"[^>]*>测试图片<\/p>/)?.[1] || '';
      assert(/text-align:left/i.test(captionStyle), `${id}: caption must be left aligned`);
      assert(publishHtml.includes('data-src="fixture.png"'), `${id}: user image was not emitted as data-src`);
      assert(!/<img\b[^>]*\ssrc="/i.test(publishHtml), `${id}: publish HTML still contains img src`);
      assert(publishHtml.includes('data-semantic-text="|字段|内容||---|---||English|UK VAT registered business||中文|本土企业|"'), `${id}: table semantic text missing`);
      const headerStyle = publishHtml.match(/<th[^>]*\bstyle="([^"]*)"/i)?.[1] || '';
      assert(/border-top:\s*1px/i.test(headerStyle), `${id}: table header is missing its top rule`);
      assert(/border-bottom:\s*1px/i.test(headerStyle), `${id}: table header is missing its bottom rule`);
      assert(/font-weight:\s*600/i.test(headerStyle), `${id}: table header must use 600 weight`);
      assert(!/border-(?:left|right)/i.test(headerStyle), `${id}: table header must not use vertical rules`);
      assert(!/(?:^|;)border\s*:\s*1px/i.test(headerStyle), `${id}: table header must not use a border shorthand`);
      const cellStyle = publishHtml.match(/<td[^>]*\bstyle="([^"]*)"/i)?.[1] || '';
      assert(/border-bottom:\s*1px/i.test(cellStyle), `${id}: table row is missing its bottom rule`);
      assert(!/border-(?:top|left|right)/i.test(cellStyle), `${id}: table row must not use top or vertical rules`);
      assert(!/(?:^|;)border\s*:\s*1px/i.test(cellStyle), `${id}: table row must not use a border shorthand`);
      const indentValues = [...publishHtml.matchAll(/text-indent\s*:\s*([^;"']+)/gi)]
        .map((match) => match[1].trim());
      assert(indentValues.every((value) => /^0(?:px|em)?$/i.test(value)), `${id}: body text must not be indented`);
      assert(!/<(?:script|style|iframe|form|svg|ul|ol|li)\b/i.test(publishHtml), `${id}: forbidden HTML tag found`);
      assert(!/data:image\/svg\+xml/i.test(publishHtml), `${id}: base64 SVG found`);
      assertPreviewImagesExist(previewHtml, tempRoot);

      assert.strictEqual(renderWestudio(FIXTURE, id, { ...options, useLocalImgPath: false }), publishHtml, `${id}: publish render is not deterministic`);
      assert.strictEqual(renderWestudio(FIXTURE, id, { ...options, useLocalImgPath: true }), previewHtml, `${id}: preview render is not deterministic`);
      assertSemanticMatch(FIXTURE, publishHtml, outputRoot, `${id}-semantic`);

      const publishPath = path.join(outputRoot, `${id}-wechat.html`);
      fs.writeFileSync(publishPath, publishHtml);
      runPython('validate_wechat_html.py', [publishPath], `${id}: WeChat validation failed`);
      runPython('check_images.py', [publishPath, '--asset-dir', tempRoot], `${id}: image check failed`);
      console.log(`PASS ${id}`);
    }
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }

  console.log(`PASS ${ids.length} westudio templates`);
}

main().catch(error => {
  console.error(error?.stack || error?.message || String(error));
  process.exit(1);
});
