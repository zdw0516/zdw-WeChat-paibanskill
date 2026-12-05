const { stripInlineMarkdown } = require('./document-title');

const BREAK_PUNCTUATION = /[，；：。？！?!]/;
const CLOSING_PUNCTUATION = new Set(['”', '’', '」', '』', '】', '）', '》', '〉', '〕', '］', '｝', '"', "'", ')', ']', '}']);

function displayWidth(text) {
  let width = 0;
  for (const char of String(text || '')) {
    if (/[\u3400-\u9fff\uf900-\ufaff]/.test(char)) width += 1;
    else if (/[A-Za-z0-9]/.test(char)) width += 0.56;
    else if (/\s/.test(char)) width += 0.3;
    else width += 0.7;
  }
  return width;
}

function chooseBreakIndex(text) {
  const visible = stripInlineMarkdown(text);
  if (displayWidth(visible) < 14) return -1;
  const candidates = [];
  for (let index = 0; index < text.length; index++) {
    if (!BREAK_PUNCTUATION.test(text[index])) continue;
    let breakIndex = index;
    while (breakIndex + 1 < text.length && CLOSING_PUNCTUATION.has(text[breakIndex + 1])) breakIndex++;
    const before = stripInlineMarkdown(text.slice(0, breakIndex + 1));
    const after = stripInlineMarkdown(text.slice(breakIndex + 1));
    if (displayWidth(before) < 3.8 || displayWidth(after) < 3.8) continue;
    candidates.push({
      index: breakIndex,
      balance: Math.abs(displayWidth(before) - displayWidth(after)),
      beforeWidth: displayWidth(before),
      afterWidth: displayWidth(after),
    });
  }
  if (!candidates.length) return -1;
  candidates.sort((a, b) => a.balance - b.balance || a.index - b.index);
  return candidates[0].index;
}

function insertHeadingBreak(text, separator = '<br>') {
  const source = String(text || '');
  const index = chooseBreakIndex(source);
  if (index < 0) return source;
  return `${source.slice(0, index + 1)}${separator}${source.slice(index + 1)}`;
}

module.exports = { displayWidth, insertHeadingBreak };
