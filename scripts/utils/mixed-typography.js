const CJK_RANGE = '\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF';
const CJK_LATIN = new RegExp(`([${CJK_RANGE}])([A-Za-z0-9])`, 'g');
const LATIN_CJK = new RegExp(`([A-Za-z0-9])([${CJK_RANGE}])`, 'g');
const CJK_CHAR = new RegExp(`[${CJK_RANGE}]`);
const LATIN_CHAR = /[A-Za-z0-9]/;
const URL_OR_EMAIL = /(https?:\/\/[^\s<>"'，。！？；：、（）【】「」]+|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/gi;

const SKIP_TAGS = new Set(['code', 'pre', 'script', 'style', 'svg', 'textarea']);
const BLOCK_TAGS = new Set([
  'address', 'article', 'aside', 'blockquote', 'div', 'dl', 'fieldset',
  'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5',
  'h6', 'header', 'hr', 'li', 'main', 'nav', 'ol', 'p', 'section', 'table',
  'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'ul',
]);

function addCjkLatinSpaces(text) {
  return String(text || '')
    .replace(CJK_LATIN, '$1 $2')
    .replace(LATIN_CJK, '$1 $2');
}

function isCjkLatinBoundary(left, right) {
  return (CJK_CHAR.test(left) && LATIN_CHAR.test(right))
    || (LATIN_CHAR.test(left) && CJK_CHAR.test(right));
}

function tagName(token) {
  const match = token.match(/^<\/?\s*([a-z0-9-]+)/i);
  return match ? match[1].toLowerCase() : '';
}

function appendText(output, text, state) {
  if (!text) return;
  const segments = text.split(URL_OR_EMAIL);
  for (const segment of segments) {
    if (!segment) continue;
    const isUrl = URL_OR_EMAIL.test(segment);
    URL_OR_EMAIL.lastIndex = 0;
    if (isUrl) {
      if (state.lastVisible && isCjkLatinBoundary(state.lastVisible, segment[0])) {
        output.push(' ');
      }
      output.push(segment);
      state.lastVisible = segment[segment.length - 1];
      continue;
    }

    const normalized = addCjkLatinSpaces(segment);
    if (state.lastVisible && normalized && isCjkLatinBoundary(state.lastVisible, normalized[0])) {
      output.push(' ');
    }
    output.push(normalized);
    const visible = normalized.replace(/\s+$/, '');
    if (visible) state.lastVisible = visible[visible.length - 1];
  }
}

function normalizeMixedTypographyHtml(html) {
  const tokens = String(html || '').split(/(<[^>]+>)/g);
  const output = [];
  const pendingTags = [];
  let skipDepth = 0;
  const state = { lastVisible: '' };
  const flushPendingTags = () => {
    while (pendingTags.length) output.push(pendingTags.shift());
  };

  for (const token of tokens) {
    if (!token) continue;
    if (token.startsWith('<')) {
      const name = tagName(token);
      const closing = /^<\//.test(token);
      const selfClosing = /\/>$/.test(token) || name === 'br' || name === 'hr';

      if (SKIP_TAGS.has(name)) {
        flushPendingTags();
        if (closing) skipDepth = Math.max(0, skipDepth - 1);
        else if (!selfClosing) skipDepth += 1;
        state.lastVisible = '';
      } else if (BLOCK_TAGS.has(name) || selfClosing) {
        flushPendingTags();
        state.lastVisible = '';
      } else if (!closing) {
        pendingTags.push(token);
        continue;
      } else {
        flushPendingTags();
      }

      output.push(token);
      continue;
    }

    if (skipDepth > 0) {
      output.push(token);
      continue;
    }

    const firstVisible = token.replace(/^\s+/, '')[0] || '';
    const needsBoundary = state.lastVisible && firstVisible && !/^\s/.test(token)
      && isCjkLatinBoundary(state.lastVisible, firstVisible);
    if (needsBoundary) output.push(' ');
    flushPendingTags();
    if (needsBoundary) state.lastVisible = '';
    appendText(output, token, state);
  }

  flushPendingTags();
  return output.join('');
}

module.exports = { addCjkLatinSpaces, normalizeMixedTypographyHtml };
