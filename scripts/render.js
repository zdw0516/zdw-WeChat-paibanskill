const fs = require('fs');
const path = require('path');
const { renderMarkdown } = require('./presets/base');
const { getPreset, listPresets } = require('./presets/index');
const { simulateDark } = require('./utils/dark-preview');
const { extractDocumentTitle } = require('./utils/document-title');

function extractPageBackground(content, fallback) {
  const variableMatch = String(content).match(
    /background-color\s*:\s*var\(\s*--weui-BG-1\s*,\s*(#[0-9a-fA-F]{3,8})\s*\)/
  );
  if (variableMatch) return variableMatch[1];

  const literalMatch = String(content).match(
    /background-color\s*:\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))/
  );
  return literalMatch ? literalMatch[1] : fallback;
}

function buildPreviewDocument(content, title, dark = false) {
  const bodyBackground = extractPageBackground(content, dark ? '#191919' : '#fff');
  const bodyColor = dark ? '#a3a3a3' : '#333';
  const buttonBackground = dark ? '#3078cf' : '#1769c2';
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>
  html {
    min-height: 100%;
    background: ${bodyBackground};
  }
  body {
    width: 100%;
    min-height: 100vh;
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif;
    background: ${bodyBackground};
    color: ${bodyColor};
    overflow-x: hidden;
    overflow-wrap: break-word;
    word-break: normal;
  }
  img { max-width: 100%; height: auto; }
  .copy-toolbar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    width: 100%;
    max-width: 680px;
    box-sizing: border-box;
    margin: 0 auto;
    padding: 20px 16px 0;
  }
  .copy-toolbar button { border: 0; border-radius: 6px; padding: 10px 16px; background: ${buttonBackground}; color: #fff; font-size: 14px; cursor: pointer; }
  .copy-toolbar button:disabled { opacity: .6; cursor: wait; }
  .copy-toolbar span { font-size: 13px; line-height: 1.5; }
  #wechat-article-content {
    width: 100%;
    max-width: 680px;
    margin: 0 auto;
    background: transparent;
  }
</style>
</head>
<body>
${dark ? '' : `<div class="copy-toolbar">
  <button id="copy-rich-article" type="button">一键复制排版正文</button>
  <span id="copy-rich-status" role="status" aria-live="polite"></span>
</div>`}
<main id="wechat-article-content">
${content}
</main>
${dark ? '' : `<script>
(function () {
  const article = document.getElementById('wechat-article-content');
  const button = document.getElementById('copy-rich-article');
  const status = document.getElementById('copy-rich-status');

  function clipboardPayload() {
    // Only materialize the two fragile text properties; never copy all computed CSS.
    const clone = article.cloneNode(true);
    const sources = article.querySelectorAll('*');
    const targets = clone.querySelectorAll('*');
    sources.forEach((node, index) => {
      const target = targets[index];
      const css = window.getComputedStyle(node);
      const font = parseFloat(css.fontSize);
      const line = parseFloat(css.lineHeight);
      const hasText = (node.textContent || '').trim().length > 0;
      if (hasText && Number.isFinite(font)) {
        target.style.lineHeight = (Number.isFinite(line) && line >= font ? line : font * 1.8).toFixed(2) + 'px';
      }
      const align = css.textAlign;
      target.style.textAlign = ['left', 'right', 'center', 'justify'].includes(align)
        ? align : (align === 'end' ? (css.direction === 'rtl' ? 'left' : 'right') : (css.direction === 'rtl' ? 'right' : 'left'));
    });
    return { html: clone.innerHTML, plain: article.innerText || article.textContent || '' };
  }

  function copySelection(payload) {
    const selection = window.getSelection();
    if (!selection || !document.execCommand) return false;
    const saved = [];
    for (let i = 0; i < selection.rangeCount; i++) saved.push(selection.getRangeAt(i));
    let handled = false;
    const onCopy = event => {
      if (!event.clipboardData) return;
      event.clipboardData.setData('text/html', payload.html);
      event.clipboardData.setData('text/plain', payload.plain);
      event.preventDefault();
      handled = true;
    };
    document.addEventListener('copy', onCopy, true);
    try {
      const range = document.createRange();
      range.selectNodeContents(article);
      selection.removeAllRanges();
      selection.addRange(range);
      return document.execCommand('copy') && handled;
    } catch (error) {
      return false;
    } finally {
      document.removeEventListener('copy', onCopy, true);
      selection.removeAllRanges();
      for (const range of saved) selection.addRange(range);
    }
  }

  button.addEventListener('click', async function () {
    button.disabled = true;
    let copied = false;
    try {
      const payload = clipboardPayload();
      if (navigator.clipboard && navigator.clipboard.write && window.ClipboardItem) {
        try {
          const item = new window.ClipboardItem({
            'text/html': new Blob([payload.html], { type: 'text/html' }),
            'text/plain': new Blob([payload.plain], { type: 'text/plain' }),
          });
          await navigator.clipboard.write([item]);
          copied = true;
        } catch (error) {
          // Denied or unsupported API: controlled copy event, not browser serialization.
        }
      }
      if (!copied) copied = copySelection(payload);
      status.textContent = copied
        ? '已复制带排版的正文，可粘贴到公众号编辑器。'
        : '复制失败，请检查浏览器剪贴板权限。';
    } catch (error) {
      status.textContent = '复制失败，请检查浏览器剪贴板权限。';
    } finally {
      button.disabled = false;
    }
  });
})();
</script>`}
</body>
</html>`;
}

function inlinePreviewImages(html, assetDirs) {
  const mimeByExt = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' };
  function dataUri(src) {
    if (!src || /^(?:data:|https?:\/\/)/i.test(src)) return null;
    const candidates = [src, path.resolve(src), ...assetDirs.map(dir => path.resolve(dir, src))];
    const filePath = candidates.find(candidate => fs.existsSync(candidate));
    if (!filePath) return null;
    const ext = path.extname(filePath).toLowerCase();
    const mime = mimeByExt[ext];
    if (!mime) return null;
    const data = fs.readFileSync(filePath).toString('base64');
    return `data:${mime};base64,${data}`;
  }

  const withImages = html.replace(/(<img\b[^>]*?\s)src="([^"]+)"/gi, (match, prefix, src) => {
    const embedded = dataUri(src);
    return embedded ? `${prefix}src="${embedded}"` : match;
  });

  return withImages.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/gi, (match, quote, src) => {
    const embedded = dataUri(src.trim());
    return embedded ? `url("${embedded}")` : match;
  });
}

async function main() {
  const args = process.argv.slice(2);
  let mdPath = null;
  let presetId = null;
  let outputBody = null;
  let outputPreview = null;
  let outputDarkPreview = null;
  let assetDirs = [];
  let assetOutputDir = null;
  let assetUrlPrefix = '';
  let title = '文章预览';
  let titleWasSet = false;
  let headingOffset = 0;
  let showPresets = false;

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--md': mdPath = args[++i]; break;
      case '--preset': presetId = args[++i]; break;
      case '--output-body': outputBody = args[++i]; break;
      case '--output-preview': outputPreview = args[++i]; break;
      case '--output-dark-preview': outputDarkPreview = args[++i]; break;
      case '--asset-dir': assetDirs.push(args[++i]); break;
      case '--asset-output-dir': assetOutputDir = args[++i]; break;
      case '--asset-url-prefix': assetUrlPrefix = args[++i]; break;
      case '--title': title = args[++i]; titleWasSet = true; break;
      case '--heading-offset': headingOffset = parseInt(args[++i]) || 0; break;
      case '--list-presets': showPresets = true; break;
      default:
        if (!mdPath) mdPath = args[i];
        else if (!presetId) presetId = args[i];
    }
  }

  if (showPresets) {
    for (const preset of listPresets()) {
      const source = preset.meta?.source === 'westudio' ? (preset.meta.categoryLabel || 'Westudio') : '内置';
      console.log(`${preset.id}\t${preset.name}\t${source}\t${preset.tagline || ''}`);
    }
    return;
  }

  if (!mdPath || !presetId) {
    console.error('用法: node render.js --md <文章.md> --preset <预设ID> [选项]');
    console.error('');
    console.error('选项:');
    console.error('  --output-body <路径>    发布版 HTML 输出路径');
    console.error('  --output-preview <路径> 预览版 HTML 输出路径');
  console.error('  --output-dark-preview <路径> 夜间模式预览 HTML 输出路径（模拟微信 mp-darkmode 算法）');
    console.error('  --asset-dir <目录>      图片搜索目录（可多次指定）');
    console.error('  --asset-output-dir <目录> 动态生成图片的输出目录（与源素材目录分离）');
    console.error('  --asset-url-prefix <前缀> 发布版动态图片 URL 前缀，如 assets');
    console.error('  --title <标题>          预览页标题');
    console.error('  --heading-offset <N>    标题层级偏移（-1=整体升一级，1=整体降一级）');
    console.error('  --list-presets          列出全部可用预设（ID / 名称 / 分类）');
    process.exit(1);
  }

  const path = require('path');
  const fs = require('fs');
  let preset;
  if (fs.existsSync(presetId)) {
    preset = require(path.resolve(presetId));
  } else {
    preset = getPreset(presetId);
  }
  if (!preset) {
    console.error('找不到预设:', presetId);
    console.error('可用预设:', Object.keys(require('./presets/index').PRESETS).join(', '));
    process.exit(1);
  }

  const md = fs.readFileSync(mdPath, 'utf-8');
  if (!titleWasSet) title = extractDocumentTitle(md) || title;

  const absAssetDirs = assetDirs.map(d => path.resolve(d));
  const mdDir = path.dirname(path.resolve(mdPath));
  if (!absAssetDirs.includes(mdDir)) absAssetDirs.push(mdDir);
  const bodyPath = outputBody || path.join(path.dirname(mdPath), 'article-body.html');
  const previewPath = outputPreview || path.join(path.dirname(mdPath), 'article-preview.html');
  const generatedAssetDir = path.resolve(assetOutputDir || path.join(path.dirname(previewPath), 'assets'));
  fs.mkdirSync(generatedAssetDir, { recursive: true });

  let publishHtml;
  let previewHtml;
  if (preset.engine === 'westudio') {
    const { renderWestudio } = await import('./westudio/render.mjs');
    const common = { assetDirs: absAssetDirs, headingOffset, title };
    publishHtml = renderWestudio(md, preset.westudioId, { ...common, useLocalImgPath: false });
    previewHtml = renderWestudio(md, preset.westudioId, { ...common, useLocalImgPath: true });
  } else {
    publishHtml = renderMarkdown(md, preset, {
      useLocalImgPath: false,
      assetDirs: absAssetDirs,
      headingOffset,
      assetOutputDir: generatedAssetDir,
      assetUrlPrefix,
    });

    previewHtml = renderMarkdown(md, preset, {
      useLocalImgPath: true,
      assetDirs: absAssetDirs,
      headingOffset,
      assetOutputDir: generatedAssetDir,
      assetUrlPrefix,
    });
  }

  fs.writeFileSync(bodyPath, publishHtml);
  console.log('发布版 HTML:', bodyPath, '(' + publishHtml.length + ' bytes)');

  const previewWithEmbeddedImages = inlinePreviewImages(previewHtml, absAssetDirs);
  const fullPreview = buildPreviewDocument(previewWithEmbeddedImages, title);

  fs.writeFileSync(previewPath, fullPreview);
  console.log('预览版 HTML:', previewPath, '(' + fullPreview.length + ' bytes)');

  if (outputDarkPreview) {
    const darkHtml = simulateDark(previewWithEmbeddedImages);
    const darkPreview = buildPreviewDocument(darkHtml, `${title}（夜间模式预览）`, true);
    fs.writeFileSync(outputDarkPreview, darkPreview);
    console.log('夜间预览版 HTML:', outputDarkPreview, '(' + darkPreview.length + ' bytes)');
  }
}

module.exports = { buildPreviewDocument, extractPageBackground };

if (require.main === module) {
  main().catch(error => {
    console.error(error?.stack || error?.message || String(error));
    process.exit(1);
  });
}
