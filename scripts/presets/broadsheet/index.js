const CN_NUM = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾'];

const INK = '#1c1a17';
const BODY = '#3b3731';
const MUTED = '#7d766c';
const HAIRLINE = '#d8d2c8';

const STYLES = {
  outer: `box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;font-size:16px;line-height:30.4px;letter-spacing:.02em;color:${BODY};text-align:left;`,

  h2_outer: 'margin:44px 0 16px;text-align:left;',
  h2_num: `display:block;margin:0 0 8px;font-family:"Songti SC","STSong",serif;font-size:11px;line-height:1;font-weight:400;letter-spacing:2px;color:#857d72;text-align:left;`,
  h2_p: 'margin:0;text-align:left;',
  h2_strong: `font-family:"Songti SC","STSong",serif;font-size:21px;line-height:1.5em;font-weight:700;color:${INK};letter-spacing:.015em;text-align:left;text-wrap:balance;`,
  h3: `font-size:18px;line-height:1.6em;font-weight:600;color:${INK};margin:28px 0 10px;letter-spacing:.015em;text-align:left;text-wrap:balance;`,

  p: `margin:0 0 18px;font-size:16px;line-height:30.4px;letter-spacing:.02em;color:${BODY};text-align:left;`,
  br_p: 'margin:0;line-height:1em;text-align:left;',

  mark: `color:#6d3b32;font-weight:inherit;text-decoration:none;padding:0;border-radius:0;`,
  strong: `font-weight:600;color:${INK};`,

  code: 'border:1px solid var(--weui-FG-3,#e5e5e5);padding:2px 6px;border-radius:2px;font-size:14px;font-family:Consolas,Monaco,monospace;color:#5d574f;',

  quote_outer: 'margin:32px 0;padding:20px 14px;text-align:left;',
  quote_text: `color:${MUTED};font-size:15px;line-height:28.5px;letter-spacing:.02em;text-align:left;`,

  ul_outer: 'margin:20px 0 24px;',
  li: `margin:10px 0;line-height:30.4px;font-size:16px;letter-spacing:.02em;color:${BODY};`,
  li_bullet_text: 'display:inline-block;min-width:22px;margin-right:4px;color:#a29a8e;',
  li_bullet_char: '—',
  li_span: `color:${BODY};`,

  img_section: 'text-align:center;margin:34px 0 16px;',
  img: 'display:block;width:100%;max-width:100%;box-sizing:border-box;margin:0;',
  caption: 'font-size:12px;color:#6e675d;line-height:1.7;text-align:left;margin:12px 0 28px;',

  hr_section: 'height:24px;margin:0;',

  code_block: 'margin:22px 0;border:1px solid var(--weui-FG-3,#e5e5e5);padding:16px;border-radius:2px;overflow-x:auto;',
  code_pre: 'margin:0;font-size:13px;font-family:Consolas,Monaco,monospace;color:#514b43;white-space:pre-wrap;word-break:break-all;line-height:1.8;',

  table_outer: `width:100%;max-width:100%;margin:24px 0 28px;padding:0;box-sizing:border-box;overflow:hidden;`,
  table_row: 'display:flex;width:100%;align-items:stretch;box-sizing:border-box;',
  table_header_cell: `display:block;padding:10px 9px;flex:0 0 auto;color:${INK};font-size:14px;line-height:1.65;font-weight:600;text-align:left;vertical-align:middle;overflow-wrap:break-word;word-break:normal;border-top:1px solid var(--weui-FG-3,#dedede);border-bottom:1px solid var(--weui-FG-3,#dedede);box-sizing:border-box;`,
  table_cell: `display:block;padding:10px 9px;flex:0 0 auto;color:${BODY};font-size:14px;line-height:1.75;text-align:left;vertical-align:top;overflow-wrap:break-word;word-break:normal;border-bottom:1px solid ${HAIRLINE};box-sizing:border-box;`,
};

const decorations = {
  makeH2(text, parseInline, S, counter) {
    const html = parseInline(text);
    const cn = CN_NUM[counter] || String(counter);
    return `<section style="${S.h2_outer}">
  <span data-role="decoration" aria-hidden="true" style="${S.h2_num}">${cn}</span>
  <p style="${S.h2_p}"><strong style="${S.h2_strong}">${html}</strong></p>
</section>`;
  },

  makeParagraph(text, parseInline, S) {
    return `<p style="${S.p}">${parseInline(text)}</p>`;
  },

  makeBr(S) {
    return `<p style="${S.br_p}"><br></p>`;
  },

  makeImage(imgSrc, imgAlt, caption, useLocalPath, resolveImage, S) {
    const src = useLocalPath ? resolveImage(imgSrc) : imgSrc;
    const srcAttr = useLocalPath ? 'src' : 'data-src';
    let html = `<section style="${S.img_section}">
  <img ${srcAttr}="${src}" alt="${imgAlt}" style="${S.img}"/>
</section>`;
    if (caption) html += `\n<p style="${S.caption}">${caption}</p>`;
    return html;
  },

  parseInline(text, S) {
    text = text.replace(/\*\*(.+?)\*\*/g, `<strong style="${S.strong}">$1</strong>`);
    text = text.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, `<em style="font-style:normal;color:${MUTED};">$1</em>`);
    text = text.replace(/`([^`]+)`/g, `<code style="${S.code}">$1</code>`);
    return text;
  },

  makeQuote(text, parseInline, S) {
    const html = parseInline(text).replace(/\n/g, '<br/>');
    return `<section style="${S.quote_outer}">
  <p style="${S.quote_text}">${html}</p>
</section>`;
  },

  makeHr(S) {
    return `<section style="${S.hr_section}"></section>`;
  },
};

module.exports = {
  id: 'broadsheet',
  name: '报刊灰',
  tagline: '中文数字、宋体标题与黑白灰层级，传统报刊的克制版',
  description: '传统报刊方向的克制版。章节以中文数字起头，宋体标题配黑白灰层级，正文 16px 左对齐，引用左对齐、以留白收束，不使用荧光高亮与彩色块。',
  suitableFor: ['政经评论', '文化随笔', '深度长文', '人物专访', '历史人文'],
  meta: {
    primaryColor: INK,
    textColor: BODY,
    darkMode: 'weui-var',
  },
  STYLES,
  decorations,
};
