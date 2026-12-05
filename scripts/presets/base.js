const fs = require('fs');
const path = require('path');
const { normalizeMixedTypographyHtml } = require('../utils/mixed-typography');
const { insertHeadingBreak } = require('../utils/heading-layout');

const MOBILE_ROOT_STYLE = "width:100%; max-width:100%; min-width:0; box-sizing:border-box; overflow-x:hidden; overflow-wrap:break-word; word-break:normal; text-size-adjust:100%; -webkit-text-size-adjust:100%;";
const ROOT_CONTENT_GUTTER = 'padding-left:16px; padding-right:16px;';

function hasEnglishText(text) {
  const latin = (String(text).match(/[A-Za-z]/g) || []).length;
  const cjk = (String(text).match(/[\u3400-\u9fff]/g) || []).length;
  return latin >= 6 && (cjk === 0 || latin >= cjk * 0.2);
}

function stabilizeTextLayout(html, sourceText, { preserveAlignment = false } = {}) {
  const leftAlign = !preserveAlignment && hasEnglishText(sourceText);
  let safetyAdded = false;
  let leftApplied = false;
  return html.replace(/style="([^"]*)"/g, (match, css) => {
    let next = css;
    if (!safetyAdded) {
      next += '; max-width:100%; min-width:0; white-space:normal; overflow-wrap:break-word; word-break:normal;';
      safetyAdded = true;
    }
    if (leftAlign) {
      next = next.replace(/letter-spacing\s*:\s*[^;]+;?/gi, 'letter-spacing:normal;');
      if (!leftApplied && /text-align\s*:\s*justify/gi.test(next)) {
        next = next.replace(/text-align\s*:\s*justify/gi, 'text-align:left');
        leftApplied = true;
      }
    }
    return `style="${next}"`;
  });
}

function escapeAttribute(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// 根容器会被追加 width:100% + box-sizing:border-box。预设里若带横向 margin，
// 在窄屏下会与 width:100% 叠加造成左右边距不对称甚至被 overflow-x:hidden 裁切。
// 统一把根容器的横向 margin 转成横向 padding，视觉留白不变，且对称、不溢出。
function normalizeRootStyle(css) {
  let left = 0;
  let right = 0;

  // margin 简写（1-4 个值）拆开后清零左右分量
  css = css.replace(/margin\s*:\s*([^;]+)/i, (match, val) => {
    const parts = String(val).trim().split(/\s+/).filter(Boolean);
    let top = '0', bottom = '0';
    if (parts.length === 1) {
      top = bottom = parts[0]; left = parseFloat(parts[0]) || 0; right = left;
    } else if (parts.length === 2) {
      top = bottom = parts[0]; left = parseFloat(parts[1]) || 0; right = left;
    } else if (parts.length === 3) {
      top = parts[0]; bottom = parts[2]; left = parseFloat(parts[1]) || 0; right = left;
    } else if (parts.length >= 4) {
      top = parts[0]; right = parseFloat(parts[1]) || 0; bottom = parts[2]; left = parseFloat(parts[3]) || 0;
    }
    return `margin:${top} 0 ${bottom} 0`;
  });

  // 独立的 margin-left / margin-right
  css = css.replace(/margin-left\s*:\s*([^;]+)/i, (m, val) => { left = parseFloat(val) || 0; return 'margin-left:0'; });
  css = css.replace(/margin-right\s*:\s*([^;]+)/i, (m, val) => { right = parseFloat(val) || 0; return 'margin-right:0'; });

  if (left || right) {
    let padLeft = left;
    let padRight = right;
    // 已有独立 padding 声明则累加；没有就直接追加（后置声明覆盖 padding 简写的对应方向）
    css = css.replace(/padding-left\s*:\s*([^;]+)/i, (m, val) => { padLeft += parseFloat(val) || 0; return 'padding-left:0'; });
    css = css.replace(/padding-right\s*:\s*([^;]+)/i, (m, val) => { padRight += parseFloat(val) || 0; return 'padding-right:0'; });
    css += `; padding-left:${padLeft}px; padding-right:${padRight}px;`;
  }
  return css;
}

function zeroTopMargin(html) {
  return String(html).replace(/style="([^"]*)"/, (match, css) => `style="${css};margin-top:0;"`);
}

function renderMarkdown(md, preset, options = {}) {
  const {
    useLocalImgPath = false,
    assetDirs = [],
    headingOffset = 0,
    assetOutputDir = null,
    assetUrlPrefix = '',
  } = options;

  // CSS font-family quotes must not terminate the surrounding HTML attribute.
  const STYLES = Object.fromEntries(Object.entries(preset.STYLES).map(([key, value]) =>
    [key, typeof value === 'string' ? value.replace(/"/g, '&quot;') : value]));
  const decos = preset.decorations || {};
  let h2Counter = 0;

  // 章节容器模式：preset 定义 openSection/closeSection + sectionHeadingLevel 后启用。
  // 每个匹配层级的标题开启一个独立容器（可含标题本身），用于「一个章节一个框」的复刻需求。
  const sectionMode = typeof decos.openSection === 'function' && typeof decos.closeSection === 'function';
  const sectionLevel = decos.sectionHeadingLevel || 0;
  let sectionIndex = 0;
  let sectionOpen = false;
  let documentTitleSeen = false;

  const normalizedAssetUrlPrefix = String(assetUrlPrefix || '').replace(/^\/+|\/+$/g, '');
  const assetUrl = (fileName) => normalizedAssetUrlPrefix
    ? path.posix.join(normalizedAssetUrlPrefix, fileName)
    : fileName;

  if (decos.setAssetDir && assetOutputDir) {
    decos.setAssetDir(assetOutputDir, useLocalImgPath, {
      assetUrl,
      assetUrlPrefix: normalizedAssetUrlPrefix,
      outputDir: assetOutputDir,
    });
  }

  function resolveImage(imgName) {
    if (/^https?:\/\//.test(imgName) || imgName.startsWith('data:')) {
      return imgName;
    }
    for (const dir of assetDirs) {
      const p = path.join(dir, imgName);
      if (fs.existsSync(p)) return p;
    }
    return imgName;
  }

  function parseInline(text) {
    // 金句高亮：==金句== → 仅用字体颜色区分。预设可在 STYLES.mark 自定义强调色。
    const markStyle = STYLES.mark || 'color:#6f5439;font-weight:inherit;text-decoration:none;padding:0;border-radius:0;';
    text = String(text).replace(/==(.+?)==/g, `<span style="${markStyle}">$1</span>`);
    if (decos.parseInline) return decos.parseInline(text, STYLES);
    text = text.replace(/\*\*(.+?)\*\*/g,
      `<span style="${STYLES.strong || 'font-weight: bold;'}">$1</span>`);
    text = text.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g,
      '<span style="font-style: italic;">$1</span>');
    text = text.replace(/`([^`]+)`/g,
      `<code style="${STYLES.code || 'border:1px solid var(--weui-FG-3,#e5e5e5);padding:2px 6px;border-radius:3px;font-size:14px;font-family:Consolas,monospace;'}">$1</code>`);
    return text;
  }

  function makeParagraph(text) {
    if (decos.makeParagraph) return stabilizeTextLayout(decos.makeParagraph(text, parseInline, STYLES), text);
    const html = parseInline(text);
    return stabilizeTextLayout(`<p style="${STYLES.p || 'margin: 16px 0; line-height: 1.8; font-size: 15px; color: #333;'}">${html}</p>`, text);
  }

  function makeBr() {
    if (decos.makeBr !== undefined) return decos.makeBr(STYLES);
    if (STYLES.br_p) {
      return `<p style="${STYLES.br_p}"><br></p>`;
    }
    return '';
  }

  function makeH2(text, first = false) {
    h2Counter++;
    const heading = insertHeadingBreak(text, '<br>');
    if (decos.makeH2) {
      const html = decos.makeH2(heading, parseInline, STYLES, h2Counter);
      return stabilizeTextLayout(first ? zeroTopMargin(html) : html, text, { preserveAlignment: true });
    }
    const headingHtml = parseInline(heading);
    const htmlOut = `<p style="${STYLES.h2 || 'font-size: 20px; font-weight: 600; margin: 42px 0 16px; color: #222;'}">${headingHtml}</p>`;
    return stabilizeTextLayout(first ? zeroTopMargin(htmlOut) : htmlOut, text, { preserveAlignment: true });
  }

  function makeH3(text, first = false) {
    const heading = insertHeadingBreak(text, '<br>');
    if (decos.makeH3) {
      const html = decos.makeH3(heading, parseInline, STYLES);
      return stabilizeTextLayout(first ? zeroTopMargin(html) : html, text, { preserveAlignment: true });
    }
    const headingHtml = parseInline(heading);
    const htmlOut = `<p style="${STYLES.h3 || 'font-size: 18px; font-weight: 600; margin: 28px 0 10px; color: #222;'}">${headingHtml}</p>`;
    return stabilizeTextLayout(first ? zeroTopMargin(htmlOut) : htmlOut, text, { preserveAlignment: true });
  }

  function makeImage(imgSrc, imgAlt, caption) {
    if (decos.makeImage) return decos.makeImage(imgSrc, imgAlt, caption, useLocalImgPath, resolveImage, STYLES);
    const src = useLocalImgPath ? resolveImage(imgSrc) : imgSrc;
    const srcAttr = useLocalImgPath ? 'src' : 'data-src';
    const imgStyle = STYLES.img || 'max-width: 100%; height: auto;';
    const imgSectionStyle = STYLES.img_section || 'text-align: center; margin: 16px 0;';
    let html = `<section style="${imgSectionStyle}">
  <img ${srcAttr}="${src}" alt="${imgAlt}" style="${imgStyle}"/>
</section>`;
    if (caption) {
      const capStyle = STYLES.caption || 'text-align: center; color: #888; font-size: 13px; margin: 8px 0 16px;';
      html += `\n<p style="${capStyle}">${caption}</p>`;
    }
    return html;
  }

  function makeQuote(text) {
    if (decos.makeQuote) return stabilizeTextLayout(decos.makeQuote(text, parseInline, STYLES), text);
    const html = parseInline(text).replace(/\n/g, '<br/>');
    const outer = STYLES.quote_outer || 'border-left: 4px solid #ddd; padding: 12px 20px; margin: 16px 0;';
    const textStyle = STYLES.quote_text || STYLES.quote_span || 'color: #666; font-size: 14px; line-height: 1.6;';
    return stabilizeTextLayout(`<section style="${outer}">
  <span style="${textStyle}">${html}</span>
</section>`, text);
  }

  function makeUl(items) {
    if (decos.makeUl) return stabilizeTextLayout(decos.makeUl(items, parseInline, STYLES), items.join(' '));
    let inner = '';
    items.forEach(item => {
      const html = parseInline(item);
      const liStyle = STYLES.li || 'margin-bottom: 8px; line-height: 1.6;';
      const bulletStyle = STYLES.li_bullet_text || 'margin-right: 8px; color: #999;';
      const bulletChar = STYLES.li_bullet_char || '•';
      const spanStyle = STYLES.li_span || '';
      inner += `<section style="${liStyle}">
  <span data-role="decoration" aria-hidden="true" style="${bulletStyle}">${bulletChar}</span><span style="${spanStyle}">${html}</span>
</section>\n`;
    });
    const ulOuter = STYLES.ul_outer || 'margin: 16px 0;';
    return stabilizeTextLayout(`<section style="${ulOuter}">\n${inner}</section>`, items.join(' '));
  }

  function parseTableRow(line) {
    let value = line.trim();
    if (value.startsWith('|')) value = value.slice(1);
    if (value.endsWith('|')) value = value.slice(0, -1);
    return value.split('|').map(cell => cell.trim());
  }

  function isTableSeparator(line) {
    const cells = parseTableRow(line);
    return cells.length > 0 && cells.every(cell => /^:?-{3,}:?$/.test(cell));
  }

  function makeTable(headers, rows) {
    const columns = Math.max(headers.length, 1);
    const width = (100 / columns).toFixed(2) + '%';
    const outerStyle = STYLES.table_outer || 'width:100%; max-width:100%; margin:16px 0 20px; padding:0; box-sizing:border-box; overflow:hidden;';
    const rowStyle = STYLES.table_row || 'display:flex; width:100%; align-items:stretch; box-sizing:border-box;';
    const headerStyle = STYLES.table_header_cell || 'display:block; padding:8px 10px; flex:0 0 auto; color:rgb(30,30,30); font-size:14px; line-height:1.6; font-weight:600; text-align:left; vertical-align:middle; overflow-wrap:break-word; word-break:normal; border-top:1px solid var(--weui-FG-3,#d9d9d9); border-bottom:1px solid var(--weui-FG-3,#d9d9d9); box-sizing:border-box;';
    const cellStyle = STYLES.table_cell || 'display:block; padding:8px 10px; flex:0 0 auto; color:rgb(62,62,62); font-size:14px; line-height:1.7; text-align:left; vertical-align:top; overflow-wrap:break-word; word-break:normal; border-bottom:1px solid rgb(210,220,230); box-sizing:border-box;';
    const cells = (items, style) => items.map(item => `<section style="${style} flex:0 0 ${width}; width:${width};">${parseInline(item)}</section>`).join('');
    const cleanCell = value => String(value).replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1');
    const semanticRows = [headers, headers.map(() => '---'), ...rows];
    const semanticText = escapeAttribute(semanticRows.map(row => `|${row.map(cleanCell).join('|')}|`).join(''));
    let html = `<section data-semantic-text="${semanticText}" style="${outerStyle}"><section style="${rowStyle}">${cells(headers, headerStyle)}</section>`;
    rows.forEach(row => {
      const normalized = row.slice(0, columns);
      while (normalized.length < columns) normalized.push('');
      html += `<section style="${rowStyle}">${cells(normalized, cellStyle)}</section>`;
    });
    return html + '</section>';
  }

  function makeHr() {
    if (decos.makeHr) return decos.makeHr(STYLES);
    if (STYLES.hr_line || STYLES.hr_section) {
      const sectionS = STYLES.hr_section || 'text-align: center; margin: 24px 0;';
      const lineS = STYLES.hr_line || 'display: inline-block; width: 40%; height: 0; border-top: 1px solid #ddd;';
      return `<section style="${sectionS}">
  <span style="${lineS}"></span>
</section>`;
    }
    return `<hr style="border: none; border-top: 1px solid #ddd; margin: 24px 0;"/>`;
  }

  function makeCodeBlock(code) {
    const escaped = code.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    if (decos.makeCodeBlock) return decos.makeCodeBlock(escaped, STYLES);
    const blockStyle = STYLES.code_block || 'margin: 16px 0; border: 1px solid var(--weui-FG-3,#e5e5e5); padding: 16px; border-radius: 4px; overflow-x: auto;';
    const preStyle = STYLES.code_pre || 'margin: 0; font-size: 13px; font-family: Consolas, Monaco, monospace; color: #444; white-space: pre-wrap; word-break: break-all; line-height: 1.5;';
    return `<section style="${blockStyle}">
  <pre style="${preStyle}"><code>${escaped}</code></pre>
</section>`;
  }

  // 状态必须在解析前重置；发布版和预览版会复用同一个 preset 实例。
  const beforeContentHtml = decos.beforeContent ? decos.beforeContent(STYLES) : '';
  const lines = md.split('\n');
  const output = [];
  let inList = null;
  let listItems = [];
  let inQuote = false;
  let quoteLines = [];
  let paragraphBuffer = [];
  let inFrontmatter = false;
  let frontmatterEnded = false;

  function flushParagraph() {
    if (paragraphBuffer.length > 0) {
      output.push(makeParagraph(paragraphBuffer.join(' ')));
      paragraphBuffer = [];
    }
  }

  function flushList() {
    if ((inList === 'ul' || inList === 'ol') && listItems.length > 0) {
      output.push(makeUl(listItems));
      listItems = [];
      inList = null;
    }
  }

  function flushQuote() {
    if (inQuote && quoteLines.length > 0) {
      output.push(makeQuote(quoteLines.join('\n')));
      quoteLines = [];
      inQuote = false;
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();

    if (i === 0 && trimmed === '---') {
      inFrontmatter = true;
      continue;
    }
    if (inFrontmatter) {
      if (trimmed === '---') {
        inFrontmatter = false;
        frontmatterEnded = true;
      }
      continue;
    }

    if (trimmed === '') {
      flushParagraph();
      flushList();
      flushQuote();
      continue;
    }

    // Markdown 表格必须在解析普通段落前转换，否则 | 会被当成正文字符，手机端会横向错位。
    const nextTrimmed = lines[i + 1]?.trim() || '';
    if (/^\|.*\|$/.test(trimmed) && /^\|.*\|$/.test(nextTrimmed) && isTableSeparator(nextTrimmed)) {
      flushParagraph(); flushList(); flushQuote();
      const headers = parseTableRow(trimmed);
      const rows = [];
      i += 2;
      while (i < lines.length && /^\|.*\|$/.test(lines[i].trim())) {
        rows.push(parseTableRow(lines[i].trim()));
        i++;
      }
      i--;
      output.push(makeTable(headers, rows));
      continue;
    }

    if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
      flushParagraph(); flushList(); flushQuote();
      output.push(makeHr());
      continue;
    }

    const wikiMatch = trimmed.match(/^!\[\[(.+?)\]\]\s*$/);
    const mdImgMatch = trimmed.match(/^!\[(.+?)\]\((.+?)\)\s*$/);
    let imgSrc = null, imgAlt = '', caption = '';
    if (wikiMatch) {
      const parts = wikiMatch[1].split('|');
      imgSrc = parts[0].trim();
      imgAlt = parts[0].trim();
      if (parts.length > 1) {
        // Obsidian wikilink 的 `|480` 是显示宽度参数，不是图片说明，纯数字时忽略
        const cap = parts.slice(1).join('|').trim();
        if (cap && !/^\d+$/.test(cap)) caption = cap;
      }
    } else if (mdImgMatch) {
      imgSrc = mdImgMatch[2]; imgAlt = mdImgMatch[1]; caption = mdImgMatch[1];
    }
    if (imgSrc) {
      flushParagraph(); flushList(); flushQuote();
      output.push(makeImage(imgSrc, imgAlt, caption));
      continue;
    }

    const h1m = trimmed.match(/^# (.+)$/);
    const h2m = trimmed.match(/^## (.+)$/);
    const h3m = trimmed.match(/^### (.+)$/);

    let headingLevel = 0;
    let headingText = null;
    if (h1m) { headingLevel = 1; headingText = h1m[1]; }
    else if (h2m) { headingLevel = 2; headingText = h2m[1]; }
    else if (h3m) { headingLevel = 3; headingText = h3m[1]; }

    if (headingLevel > 0) {
      if (headingLevel === 1) {
        flushParagraph(); flushList(); flushQuote();
        if (!documentTitleSeen) {
          documentTitleSeen = true;
          continue;
        }
        headingLevel = 2;
      }
      const effectiveLevel = Math.max(2, Math.min(4, headingLevel + headingOffset));
      flushParagraph(); flushList(); flushQuote();
      const firstHeading = output.length === 0 && !beforeContentHtml;
      if (sectionMode && sectionLevel && effectiveLevel === sectionLevel) {
        // 章节容器模式：闭合上一个章节容器，再开启新容器（标题 HTML 交给 preset 决定放框内还是框外）
        let headingHtml;
        if (effectiveLevel === 2) {
          headingHtml = makeH2(headingText, firstHeading);
        } else {
          headingHtml = makeH3(headingText, firstHeading);
        }
        if (sectionOpen) {
          output.push(decos.closeSection(sectionIndex, effectiveLevel, STYLES));
        }
        sectionIndex++;
        output.push(decos.openSection(sectionIndex, effectiveLevel, headingText, headingHtml, parseInline, STYLES));
        sectionOpen = true;
      } else if (effectiveLevel === 2) {
        output.push(makeH2(headingText, firstHeading));
      } else if (effectiveLevel === 3) {
        output.push(makeH3(headingText, firstHeading));
      } else {
        output.push(makeH3(headingText, firstHeading));
      }
      continue;
    }

    const qm = trimmed.match(/^> ?(.*)$/);
    if (qm) {
      flushParagraph(); flushList();
      inQuote = true; quoteLines.push(qm[1]);
      continue;
    }

    const ulm = trimmed.match(/^[-*+] (.+)$/);
    if (ulm) {
      flushParagraph(); flushQuote();
      if (inList !== 'ul') { flushList(); inList = 'ul'; }
      listItems.push(ulm[1]);
      continue;
    }

    const olm = trimmed.match(/^\d+\. (.+)$/);
    if (olm) {
      flushParagraph(); flushQuote();
      if (inList !== 'ol') { flushList(); inList = 'ol'; }
      listItems.push(olm[1]);
      continue;
    }

    if (trimmed.startsWith('```')) {
      flushParagraph(); flushList(); flushQuote();
      let code = []; i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        code.push(lines[i]); i++;
      }
      output.push(makeCodeBlock(code.join('\n')));
      continue;
    }

    flushList(); flushQuote();
    paragraphBuffer.push(trimmed);

    const next = lines[i + 1]?.trim() || '';
    if (next === '' || /^[-*+#>]/.test(next) || /^!\[/.test(next) || /^---+$/.test(next) || /^\d+\./.test(next) || /^```/.test(next)) {
      flushParagraph();
    }
  }

  flushParagraph(); flushList(); flushQuote();
  if (sectionOpen) {
    output.push(decos.closeSection(sectionIndex, sectionLevel, STYLES));
  }

  let inner = output.join('\n');
  if (beforeContentHtml) inner = beforeContentHtml + '\n' + inner;
  if (decos.afterContent) inner = inner + '\n' + decos.afterContent(STYLES);
  const html = STYLES.outer
    ? `<section style="${normalizeRootStyle(STYLES.outer)};${MOBILE_ROOT_STYLE}${ROOT_CONTENT_GUTTER}">\n${inner}\n</section>`
    : `<section style="${MOBILE_ROOT_STYLE}${ROOT_CONTENT_GUTTER}">\n${inner}\n</section>`;
  return normalizeMixedTypographyHtml(html);
}

module.exports = { renderMarkdown };
