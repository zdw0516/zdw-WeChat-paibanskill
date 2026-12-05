// Markdown -> the document shape consumed by the vendored Ryan-WeStudio renderer.
// The subset mirrors the Markdown features supported by zdw-WeChat-paibanskill:
// headings, paragraphs, quotes, lists, images, code blocks, tables and rules.
import headingLayout from '../utils/heading-layout.js';

const { insertHeadingBreak } = headingLayout;

const SAFE_LINK = /^(https?:|mailto:)/i;

const text = (value, marks = []) => {
  const node = { type: 'text', text: String(value) };
  if (marks.length) node.marks = marks;
  return node;
};

const paragraph = content => ({ type: 'paragraph', content });
const heading = (level, content, attrs = {}) => ({ type: 'heading', attrs: { level, ...attrs }, content });

function parseInline(source, inherited = []) {
  const result = [];
  let buffer = '';
  const flush = () => {
    if (buffer) {
      result.push(text(buffer, inherited));
      buffer = '';
    }
  };

  for (let i = 0; i < source.length;) {
    if (source[i] === '`') {
      const end = source.indexOf('`', i + 1);
      if (end !== -1) {
        flush();
        result.push(text(source.slice(i + 1, end), [...inherited, { type: 'code' }]));
        i = end + 1;
        continue;
      }
    }

    if (source.startsWith('**', i)) {
      const end = source.indexOf('**', i + 2);
      if (end !== -1) {
        flush();
        result.push(...parseInline(source.slice(i + 2, end), [...inherited, { type: 'bold' }]));
        i = end + 2;
        continue;
      }
    }

    if (source.startsWith('==', i)) {
      const end = source.indexOf('==', i + 2);
      if (end !== -1) {
        flush();
        result.push(...parseInline(source.slice(i + 2, end), [...inherited, { type: 'highlight' }]));
        i = end + 2;
        continue;
      }
    }

    if (source[i] === '[') {
      const close = source.indexOf(']', i + 1);
      const open = close === -1 ? -1 : source.indexOf('(', close + 1);
      const end = open === -1 ? -1 : source.indexOf(')', open + 1);
      if (close !== -1 && open === close + 1 && end !== -1) {
        const label = source.slice(i + 1, close);
        const href = source.slice(open + 1, end).trim();
        flush();
        const linkMark = SAFE_LINK.test(href) ? [{ type: 'link', attrs: { href } }] : [];
        result.push(...parseInline(label, [...inherited, ...linkMark]));
        i = end + 1;
        continue;
      }
    }

    if (source[i] === '*' && source[i + 1] !== '*') {
      const end = source.indexOf('*', i + 1);
      if (end !== -1 && source[end + 1] !== '*') {
        flush();
        result.push(...parseInline(source.slice(i + 1, end), [...inherited, { type: 'italic' }]));
        i = end + 1;
        continue;
      }
    }

    buffer += source[i];
    i++;
  }
  flush();
  return result.length ? result : [text('')];
}

function splitTableRow(line) {
  let value = line.trim();
  if (value.startsWith('|')) value = value.slice(1);
  if (value.endsWith('|')) value = value.slice(0, -1);
  return value.split('|').map(cell => cell.trim());
}

const isTableSeparator = line => /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(line.trim());

function tableRow(cells, header = false) {
  return {
    type: 'tableRow',
    content: cells.map(cell => ({
      type: header ? 'tableHeader' : 'tableCell',
      content: parseInline(cell),
    })),
  };
}

function parseFrontmatter(lines) {
  if (lines[0]?.trim() !== '---') return { title: '', digest: '', start: 0 };
  let end = 1;
  while (end < lines.length && lines[end].trim() !== '---') end++;
  if (end >= lines.length) return { title: '', digest: '', start: 0 };
  const attrs = { title: '', digest: '' };
  for (const line of lines.slice(1, end)) {
    const match = line.match(/^(title|digest)\s*:\s*(.*)$/);
    if (!match) continue;
    attrs[match[1]] = match[2].trim().replace(/^["']|["']$/g, '');
  }
  return { ...attrs, start: end + 1 };
}

export function markdownToDoc(markdown, templateId, options = {}) {
  const lines = String(markdown).replace(/\r\n?/g, '\n').split('\n');
  const front = parseFrontmatter(lines);
  const content = [];
  let i = front.start;
  let documentTitleSeen = false;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i++;
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+?)\s*#*$/);
    if (headingMatch) {
      const sourceLevel = headingMatch[1].length;
      if (sourceLevel === 1 && !documentTitleSeen) {
        documentTitleSeen = true;
        i++;
        continue;
      }
      const sourceText = headingMatch[2];
      const level = Math.max(2, Math.min(4, (sourceLevel === 1 ? 2 : sourceLevel) + (options.headingOffset || 0)));
      const attrs = { marginTop: content.length === 0 && level === 2 ? 0 : undefined };
      content.push(heading(level, parseInline(insertHeadingBreak(sourceText, '\n')), attrs));
      i++;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
      content.push({ type: 'horizontalRule' });
      i++;
      continue;
    }

    if (line.startsWith('```') || line.startsWith('~~~')) {
      const fence = line.slice(0, 3);
      const code = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence)) {
        code.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      content.push({ type: 'codeBlock', content: [text(code.join('\n'))] });
      continue;
    }

    const wikiImage = line.match(/^!\[\[(.+?)\]\]\s*$/);
    const mdImage = line.match(/^!\[(.*?)\]\((.+?)\)\s*$/);
    if (wikiImage || mdImage) {
      let src = '';
      let alt = '';
      let caption = '';
      if (wikiImage) {
        const parts = wikiImage[1].split('|');
        src = parts[0].trim();
        alt = src;
        const cap = parts.slice(1).join('|').trim();
        if (cap && !/^\d+$/.test(cap)) caption = cap;
      } else {
        alt = mdImage[1].trim();
        src = mdImage[2].trim();
        caption = alt;
      }
      content.push({ type: 'image', attrs: { src, alt, caption, scale: null } });
      i++;
      continue;
    }

    if (line.startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      const rows = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      const width = Math.max(headers.length, 1);
      const normalized = rows.map(row => {
        const next = row.slice(0, width);
        while (next.length < width) next.push('');
        return next;
      });
      content.push({
        type: 'table',
        content: [tableRow(headers, true), ...normalized.map(row => tableRow(row))],
      });
      continue;
    }

    if (line.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      const quoteContent = [];
      let buffer = [];
      const flush = () => {
        if (buffer.length) {
          quoteContent.push(paragraph(parseInline(buffer.join(' '))));
          buffer = [];
        }
      };
      for (const quoteLine of quoteLines) {
        if (!quoteLine.trim()) flush();
        else buffer.push(quoteLine.trim());
      }
      flush();
      content.push({ type: 'blockquote', content: quoteContent });
      continue;
    }

    const listMatch = line.match(/^([-*+]|\d+[.)])\s+(.*)$/);
    if (listMatch) {
      const ordered = /^\d/.test(listMatch[1]);
      const items = [];
      const start = ordered ? parseInt(listMatch[1], 10) || 1 : 1;
      while (i < lines.length) {
        const current = lines[i].trim();
        const match = current.match(/^([-*+]|\d+[.)])\s+(.*)$/);
        if (!match) break;
        if (/^\d/.test(match[1]) !== ordered) break;
        items.push({
          type: 'listItem',
          content: [paragraph(parseInline(match[2]))],
        });
        i++;
      }
      content.push({
        type: ordered ? 'orderedList' : 'bulletList',
        attrs: ordered ? { start } : undefined,
        content: items,
      });
      continue;
    }

    const buffer = [line];
    i++;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (!next) break;
      if (/^(#{1,4})\s+/.test(next) || /^(-{3,}|\*{3,}|_{3,})$/.test(next) ||
          next.startsWith('>') || next.startsWith('```') || next.startsWith('~~~') ||
          /^([-*+]|\d+[.)])\s+/.test(next) || /^!\[/.test(next) ||
          (next.startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))) break;
      buffer.push(next);
      i++;
    }
    content.push(paragraph(parseInline(buffer.join(' '))));
  }

  return {
    type: 'doc',
    attrs: {
      title: front.title || options.title || '',
      digest: front.digest || '',
      templateId,
      pageMargin: null,
    },
    content,
  };
}
