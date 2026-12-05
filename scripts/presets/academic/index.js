const INK = '#24211d';
const BODY = '#332f29';
const MUTED = '#766f65';
const HAIRLINE = '#d9d3c9';
const SERIF = '"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC","Times New Roman",serif';

const STYLES = {
  outer: `box-sizing:border-box;font-family:${SERIF};font-size:16px;line-height:30.4px;letter-spacing:.015em;color:${BODY};text-align:left;`,


  h2: `font-family:${SERIF};font-size:20px;line-height:1.55em;font-weight:700;color:${INK};margin:42px 0 16px;letter-spacing:.015em;text-align:left;text-wrap:balance;`,
  h3: `font-family:${SERIF};font-size:18px;line-height:1.6em;font-weight:700;color:${INK};margin:28px 0 10px;letter-spacing:.015em;text-align:left;text-wrap:balance;`,

  p: `margin:0 0 18px;font-size:16px;line-height:30.4px;letter-spacing:.015em;color:${BODY};text-align:left;text-indent:0;`,
  br_p: 'margin:0;line-height:1em;text-align:left;',

  mark: `color:#6b3f35;font-weight:inherit;text-decoration:none;padding:0;border-radius:0;`,
  strong: `font-weight:700;color:${INK};`,

  code: 'border:1px solid var(--weui-FG-3,#e5e5e5);padding:2px 6px;border-radius:2px;font-size:14px;font-family:Consolas,Monaco,monospace;color:#5c554c;',

  quote_outer: `margin:30px 0;padding:3px 0 3px 18px;border-left:1px solid #b8b0a4;`,
  quote_text: `font-family:${SERIF};color:${MUTED};font-size:15px;line-height:28.5px;letter-spacing:.015em;text-align:left;text-indent:0;`,

  ul_outer: 'margin:20px 0 24px;',
  li: `margin:10px 0;line-height:30.4px;font-size:16px;letter-spacing:.015em;color:${BODY};`,
  li_bullet_text: 'display:inline-block;min-width:22px;margin-right:4px;color:#a39b8e;',
  li_bullet_char: '—',
  li_span: `color:${BODY};`,

  img_section: 'text-align:center;margin:34px 0 16px;',
  img: 'display:block;width:100%;max-width:100%;box-sizing:border-box;margin:0;',
  caption: `font-family:${SERIF};font-size:12px;color:#6f675c;line-height:1.7;text-align:left;margin:12px 0 28px;`,

  hr_section: 'height:24px;margin:0;',

  code_block: 'margin:22px 0;border:1px solid var(--weui-FG-3,#e5e5e5);padding:16px;border-radius:2px;overflow-x:auto;',
  code_pre: 'margin:0;font-size:13px;font-family:Consolas,Monaco,monospace;color:#514b43;white-space:pre-wrap;word-break:break-all;line-height:1.8;',

  table_outer: `width:100%;max-width:100%;margin:24px 0 28px;padding:0;box-sizing:border-box;overflow:hidden;`,
  table_row: 'display:flex;width:100%;align-items:stretch;box-sizing:border-box;',
  table_header_cell: `display:block;padding:10px 9px;flex:0 0 auto;color:${INK};font-size:14px;line-height:1.65;font-weight:600;text-align:left;vertical-align:middle;overflow-wrap:break-word;word-break:normal;border-top:1px solid var(--weui-FG-3,#dedede);border-bottom:1px solid var(--weui-FG-3,#dedede);box-sizing:border-box;`,
  table_cell: `display:block;padding:10px 9px;flex:0 0 auto;color:${BODY};font-size:14px;line-height:1.75;text-align:left;vertical-align:top;overflow-wrap:break-word;word-break:normal;border-bottom:1px solid ${HAIRLINE};box-sizing:border-box;`,
};

const decorations = {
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
  id: 'academic',
  name: '学术论文',
  tagline: '宋体正文、左对齐与细线，安静的论文式排字',
  description: '论文式版式。宋体 16px、30.4px 行高、正文左对齐且不缩进，H2/H3 靠字号与留白分节；引用只用一根灰色竖线，不使用装饰引号和荧光高亮。',
  suitableFor: ['研究报告', '学术科普', '政策解读', '深度长文', '论文摘要'],
  meta: {
    primaryColor: INK,
    textColor: BODY,
    darkMode: 'weui-var',
  },
  STYLES,
  decorations,
};
