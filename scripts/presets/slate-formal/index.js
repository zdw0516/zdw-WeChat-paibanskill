const SLATE = '#3f4a56';
const INK = '#23292f';
const BODY = '#3b4148';
const MUTED = '#727b84';
const HAIRLINE = '#d9dde1';

const STYLES = {
  outer: `box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;font-size:16px;line-height:30.4px;letter-spacing:.02em;color:${BODY};text-align:left;`,


  h2: `font-size:20px;line-height:1.5em;font-weight:600;color:${INK};margin:42px 0 16px;padding-left:12px;border-left:2px solid ${SLATE};letter-spacing:.02em;text-align:left;text-wrap:balance;`,
  h3: `font-size:18px;line-height:1.6em;font-weight:600;color:${INK};margin:28px 0 10px;letter-spacing:.02em;text-align:left;text-wrap:balance;`,

  p: `margin:0 0 18px;font-size:16px;line-height:30.4px;letter-spacing:.02em;color:${BODY};text-align:left;`,
  br_p: 'margin:0;line-height:1em;text-align:left;',

  mark: `color:#4f6f8c;font-weight:inherit;text-decoration:none;padding:0;border-radius:0;`,
  strong: `font-weight:600;color:${INK};`,

  code: 'border:1px solid var(--weui-FG-3,#e5e5e5);padding:2px 6px;border-radius:2px;font-size:14px;font-family:Consolas,Monaco,monospace;color:#4e5863;',

  quote_outer: `margin:30px 0;padding:3px 0 3px 18px;border-left:1px solid #9aa4ae;`,
  quote_text: `color:${MUTED};font-size:15px;line-height:28.5px;letter-spacing:.02em;text-align:left;`,

  ul_outer: 'margin:20px 0 24px;',
  li: `margin:10px 0;line-height:30.4px;font-size:16px;letter-spacing:.02em;color:${BODY};`,
  li_bullet_text: 'display:inline-block;min-width:22px;margin-right:4px;color:#98a2ac;',
  li_bullet_char: '—',
  li_span: `color:${BODY};`,

  img_section: 'text-align:center;margin:34px 0 16px;',
  img: 'display:block;width:100%;max-width:100%;box-sizing:border-box;margin:0;',
  caption: 'font-size:12px;color:#677078;line-height:1.7;text-align:left;margin:12px 0 28px;',

  hr_section: 'height:24px;margin:0;',

  code_block: 'margin:22px 0;border:1px solid var(--weui-FG-3,#e5e5e5);padding:16px;border-radius:3px;overflow-x:auto;',
  code_pre: 'margin:0;font-size:13px;font-family:Consolas,Monaco,monospace;color:#4c5660;white-space:pre-wrap;word-break:break-all;line-height:1.8;',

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
    text = text.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, `<em style="font-style:normal;color:${SLATE};">$1</em>`);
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
  id: 'slate-formal',
  name: '深灰报告',
  tagline: '无卡片深灰报告结构，小标题与竖线，正式克制',
  description: '无卡片的深灰报告版式。小标题靠字重、留白与 2px 竖线建立层级；正文 16px 左对齐，引用与表格只用灰白细线，不再使用浅灰底与白色卡片。',
  suitableFor: ['行业分析', '工作汇报', '商业研究', '政策解读', '数据报告'],
  meta: {
    primaryColor: SLATE,
    textColor: BODY,
    darkMode: 'weui-var',
  },
  STYLES,
  decorations,
};
