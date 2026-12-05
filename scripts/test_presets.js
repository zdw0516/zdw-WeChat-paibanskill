const assert = require('assert');
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { renderMarkdown } = require('./presets/base');
const { PRESETS } = require('./presets/index');
const { buildAssetInventory } = require('./clone/asset_inventory');
const { analyzeStyle } = require('./clone/analyze_style');
const { buildVisualReview } = require('./clone/build_visual_review');
const { checkSvgFonts } = require('./clone/check_svg_fonts');

const PRESETS_DIR = path.join(__dirname, 'presets');
const localPresetEntries = Object.entries(PRESETS).filter(([, preset]) => preset.engine !== 'westudio');
assert.strictEqual(localPresetEntries.length, 6, 'expected 6 curated local presets');
assert.strictEqual(Object.keys(PRESETS).length, 10, 'expected 10 curated presets in total');
const FIXTURE = `# 第一章：包结构测试

这是一段包含 **加粗**、*斜体*、==高亮== 和 \`行内代码\` 的正文。

This mixed-language paragraph contains Budget 2026, UK VAT, and a long URL https://example.com/very-long-path/with-many-segments-that-must-wrap-on-mobile without shifting the Chinese layout。

| 字段 | 内容 |
|---|---|
| English | UK VAT registered business |
| 中文 | 英国本土企业 |

## 二级标题

### 三级标题

## 最危险的人，是还没收到邮件的人

## 他说：“先活下去。”然后呢，再谈增长

> 引用内容

- 第一项
- 第二项

---

\`\`\`js
const answer = 42;
\`\`\`

# 第二章：计数器测试

第二段正文。`;

function extractImageSources(html) {
  return [...html.matchAll(/<img[^>]+src="([^"]+)"/g)].map((match) => match[1]);
}

function assertLocalImagesExist(html, outputRoot) {
  for (const src of extractImageSources(html)) {
    if (/^(https?:|data:)/.test(src)) continue;
    const resolved = path.isAbsolute(src) ? src : path.join(outputRoot, src);
    assert(fs.existsSync(resolved), `missing preview image: ${resolved}`);
  }
}

function listPackageFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(dir, entry.name);
    return entry.isDirectory() ? listPackageFiles(target) : [path.relative(PRESETS_DIR, target)];
  }).sort();
}

function assertSemanticMatch(md, html, outputRoot, name) {
  const mdPath = path.join(outputRoot, `${name}.md`);
  const htmlPath = path.join(outputRoot, `${name}.html`);
  fs.writeFileSync(mdPath, md);
  fs.writeFileSync(htmlPath, html);
  const result = spawnSync('python3', [path.join(__dirname, 'compare_visible_text.py'), mdPath, htmlPath], { encoding: 'utf8' });
  assert.strictEqual(result.status, 0, `${name}: semantic mismatch\n${result.stdout}\n${result.stderr}`);
}

function runPython(scriptName, args, name) {
  const result = spawnSync('python3', [path.join(__dirname, scriptName), ...args], { encoding: 'utf8' });
  assert.strictEqual(result.status, 0, `${name}\n${result.stdout}\n${result.stderr}`);
  return result.stdout;
}

const legacyFiles = fs.readdirSync(PRESETS_DIR)
  .filter((name) => name.endsWith('.js') && !['base.js', 'index.js'].includes(name));
assert.deepStrictEqual(legacyFiles, [], `legacy single-file presets found: ${legacyFiles.join(', ')}`);

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ryan-wechat-preset-test-'));
const packageFilesBefore = listPackageFiles(PRESETS_DIR);

try {
  for (const [id, preset] of localPresetEntries) {
    const packageDir = path.join(PRESETS_DIR, id);
    const entryFile = path.join(packageDir, 'index.js');
    assert(fs.existsSync(entryFile), `${id}: missing package entry index.js`);
    assert.strictEqual(preset.id, id, `${id}: registry key and preset.id differ`);
    assert(preset.STYLES && preset.decorations, `${id}: incomplete preset export`);

    const outputRoot = path.join(tempRoot, id);
    const assetDir = path.join(outputRoot, 'assets');
    fs.mkdirSync(assetDir, { recursive: true });

    const publishHtml = renderMarkdown(FIXTURE, preset, {
      useLocalImgPath: false,
      assetOutputDir: assetDir,
    });
    const previewHtml = renderMarkdown(FIXTURE, preset, {
      useLocalImgPath: true,
      assetOutputDir: assetDir,
    });

    assert(publishHtml.length > 500, `${id}: publish HTML unexpectedly short`);
    assert(previewHtml.length > 500, `${id}: preview HTML unexpectedly short`);
    assert(!publishHtml.includes('第一章：包结构测试'), `${id}: document title leaked into article body`);
    assert(publishHtml.includes('第二章：计数器测试'), `${id}: later H1 was dropped instead of demoted`);
    assert(/最危险的人，<br\s*\/?>是还没收到邮件的人/.test(publishHtml), `${id}: long heading was not broken at punctuation`);
    assert(/先活下去。”<br\s*\/?>然后呢/.test(publishHtml), `${id}: closing quote must stay with the first heading line`);
    assert(!/<p[^>]*line-height:1em[^>]*>\s*<br\b/i.test(publishHtml), `${id}: blank paragraph spacing still present`);
    const highlightStyle = publishHtml.match(/<span style="([^"]*)">高亮<\/span>/)?.[1] || '';
    assert(/color:/i.test(highlightStyle), `${id}: highlight has no text color`);
    assert(!/background/i.test(highlightStyle), `${id}: highlight must not use a background`);
    assert(/font-weight:inherit/i.test(highlightStyle), `${id}: highlight should not change font weight`);
    assert(publishHtml.includes('max-width:100%'), `${id}: missing mobile width guard`);
    assert(publishHtml.includes('overflow-wrap:break-word'), `${id}: missing mixed-language wrapping guard`);
    const rootStyle = publishHtml.match(/^<section style="([^"]*)"/)?.[1] || '';
    assert(/padding-left:16px/i.test(rootStyle), `${id}: root is missing the 16px left content gutter`);
    assert(/padding-right:16px/i.test(rootStyle), `${id}: root is missing the 16px right content gutter`);
    assert(!/background/i.test(rootStyle), `${id}: root must not set a page background`);
    assert(!/background(?:-color)?\s*:/i.test(publishHtml), `${id}: article HTML must not contain background declarations`);
    assert(/text-align:left/i.test(preset.STYLES.caption), `${id}: caption must be left aligned`);
    assert(publishHtml.includes('data-semantic-text="|字段|内容||---|---|'), `${id}: markdown table was not normalized`);
    assert(publishHtml.includes('display:flex'), `${id}: table is not using a mobile-safe flex layout`);
    assert(!/border(?:-top|-bottom)?\s*:/i.test(preset.STYLES.table_outer), `${id}: table outer frame must not use borders`);
    assert(/border-top\s*:/i.test(preset.STYLES.table_header_cell), `${id}: table header is missing its top rule`);
    assert(/border-bottom\s*:/i.test(preset.STYLES.table_header_cell), `${id}: table header is missing its bottom rule`);
    assert(!/border-(?:left|right)/i.test(preset.STYLES.table_header_cell), `${id}: table header must not use vertical rules`);
    assert(/font-weight\s*:\s*600/i.test(preset.STYLES.table_header_cell), `${id}: table header must use 600 weight`);
    assert(/border-bottom\s*:/i.test(preset.STYLES.table_cell), `${id}: table row is missing its bottom rule`);
    assert(!/border-(?:top|left|right)/i.test(preset.STYLES.table_cell), `${id}: table row must not use top or vertical rules`);
    assert(publishHtml.includes('text-align:left'), `${id}: English-heavy paragraph was not left aligned`);
    assert(!publishHtml.includes('text-align:justify'), `${id}: justified text is not allowed`);
    const indentValues = [...publishHtml.matchAll(/text-indent\s*:\s*([^;"']+)/gi)]
      .map((match) => match[1].trim());
    assert(indentValues.every((value) => /^0(?:px|em)?$/i.test(value)), `${id}: body text must not be indented`);
    assert(!/<(?:script|style|iframe|form|svg|ul|ol|li)\b/i.test(publishHtml), `${id}: forbidden HTML tag found`);
    assert(!/data:image\/svg\+xml/i.test(publishHtml), `${id}: base64 SVG found`);
    if (id === 'academic') {
      assert(/font-family:&quot;Songti SC&quot;/i.test(rootStyle), 'academic: serif font must survive the mobile root guard');
    }
    if (id === 'broadsheet') {
      assert(/>壹<\/span>/.test(publishHtml) && />贰<\/span>/.test(publishHtml), 'broadsheet: Chinese chapter numerals are missing');
    }
    assertLocalImagesExist(previewHtml, outputRoot);
    const publishAgain = renderMarkdown(FIXTURE, preset, {
      useLocalImgPath: false,
      assetOutputDir: assetDir,
    });
    const previewAgain = renderMarkdown(FIXTURE, preset, {
      useLocalImgPath: true,
      assetOutputDir: assetDir,
    });
    assert.strictEqual(publishAgain, publishHtml, `${id}: publish render is not deterministic`);
    assert.strictEqual(previewAgain, previewHtml, `${id}: preview render is not deterministic`);
    assertSemanticMatch(FIXTURE, publishHtml, outputRoot, `${id}-semantic`);
    const publishPath = path.join(outputRoot, `${id}-wechat.html`);
    fs.writeFileSync(publishPath, publishHtml);
    runPython('validate_wechat_html.py', [publishPath], `${id}: WeChat validation failed`);

    const fontCheck = checkSvgFonts(packageDir);
    assert.notStrictEqual(fontCheck.status, 'fail', `${id}: ${fontCheck.reason}`);

    console.log(`PASS ${id}`);
  }

  const cloneFixturePreset = PRESETS['minimal-elegant'];
  const cloneAssets = path.join(tempRoot, 'clone-assets');
  fs.mkdirSync(cloneAssets, { recursive: true });
  const referenceHtml = `<section style="text-align:center"><img src="title.gif" style="width:80px"><img src="number.jpg" style="width:60px"><img src="brush.png" style="width:420px"></section><p>正文有 <strong style="color:#f60">多色强调</strong></p><section style="border-left:3px solid #333">引用</section>`;
  const referencePath = path.join(tempRoot, 'reference.html');
  const generatedPath = path.join(tempRoot, 'generated.html');
  const inventoryPath = path.join(tempRoot, 'asset-inventory.json');
  const reviewPath = path.join(tempRoot, 'visual-review.html');
  fs.writeFileSync(referencePath, referenceHtml);
  fs.writeFileSync(generatedPath, renderMarkdown('# 标题\n\n正文有 **多色强调**\n\n> 引用', cloneFixturePreset, { useLocalImgPath: false, assetOutputDir: cloneAssets }));
  const inventory = buildAssetInventory(referenceHtml, { generatedAt: 'test' });
  fs.writeFileSync(inventoryPath, JSON.stringify(inventory, null, 2));
  assert(inventory.image_heading_candidate_count >= 1, 'asset inventory did not flag image heading candidates');
  const styleAnalysisPath = path.join(tempRoot, 'style-source.html');
  fs.writeFileSync(styleAnalysisPath, referenceHtml);
  const analysis = analyzeStyle(styleAnalysisPath);
  assert.strictEqual(analysis.emphasis.count, 1, 'style analysis did not detect emphasis');
  buildVisualReview(referencePath, generatedPath, reviewPath, { inventoryPath });
  assert(fs.existsSync(reviewPath), 'visual review HTML was not generated');
  assert(fs.existsSync(reviewPath.replace(/\.html$/, '.json')), 'visual review manifest was not generated');

  assert.deepStrictEqual(listPackageFiles(PRESETS_DIR), packageFilesBefore, 'rendering polluted preset source packages');
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}

console.log(`PASS ${localPresetEntries.length} local preset packages`);
