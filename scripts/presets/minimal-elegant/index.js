const BODY_COLOR = '#393631';
const INK = '#1f1d1a';
const MUTED = '#756f65';
const HAIRLINE = '#ddd7cc';

const STYLES = {
  outer: `box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;font-size:16px;line-height:30.4px;letter-spacing:.02em;color:${BODY_COLOR};text-align:left;`,


  h2: `font-size:21px;line-height:1.5em;font-weight:600;color:${INK};margin:44px 0 16px;letter-spacing:.02em;text-align:left;text-wrap:balance;`,
  h3: `font-size:18px;line-height:1.6em;font-weight:600;color:${INK};margin:28px 0 10px;letter-spacing:.02em;text-align:left;text-wrap:balance;`,

  p: `margin:0 0 18px;font-size:16px;line-height:30.4px;letter-spacing:.02em;color:${BODY_COLOR};text-align:left;`,
  br_p: 'margin:0;line-height:1em;text-align:left;',

  mark: `color:#7a4a32;font-weight:inherit;text-decoration:none;padding:0;border-radius:0;`,
  strong: `font-weight:600;color:${INK};`,

  code: `border:1px solid var(--weui-FG-3,#e5e5e5);padding:2px 6px;border-radius:2px;font-size:14px;font-family:Consolas,Monaco,monospace;color:#59544c;`,

  quote_outer: `margin:30px 0;padding:3px 0 3px 18px;border-left:1px solid #bdb5a8;`,
  quote_text: `color:${MUTED};font-size:15px;line-height:28.5px;letter-spacing:.02em;text-align:left;`,

  ul_outer: 'margin:20px 0 24px;',
  li: `margin:10px 0;line-height:30.4px;font-size:16px;letter-spacing:.02em;color:${BODY_COLOR};`,
  li_bullet_text: 'display:inline-block;min-width:22px;margin-right:4px;color:#aaa296;',
  li_bullet_char: '—',
  li_span: `color:${BODY_COLOR};`,

  img_section: 'text-align:center;margin:34px 0 16px;',
  img: 'display:block;width:100%;max-width:100%;box-sizing:border-box;margin:0;',
  caption: 'font-size:12px;color:#6d665c;line-height:1.7;text-align:left;margin:12px 0 28px;',

  hr_section: 'height:24px;margin:0;',

  code_block: 'margin:22px 0;border:1px solid var(--weui-FG-3,#e5e5e5);padding:16px;border-radius:3px;overflow-x:auto;',
  code_pre: 'margin:0;font-size:13px;font-family:Consolas,Monaco,monospace;color:#514c45;white-space:pre-wrap;word-break:break-all;line-height:1.8;',

  table_outer: `width:100%;max-width:100%;margin:24px 0 28px;padding:0;box-sizing:border-box;overflow:hidden;`,
  table_row: 'display:flex;width:100%;align-items:stretch;box-sizing:border-box;',
  table_header_cell: `display:block;padding:10px 9px;flex:0 0 auto;color:${INK};font-size:14px;line-height:1.65;font-weight:600;text-align:left;vertical-align:middle;overflow-wrap:break-word;word-break:normal;border-top:1px solid var(--weui-FG-3,#dedede);border-bottom:1px solid var(--weui-FG-3,#dedede);box-sizing:border-box;`,
  table_cell: `display:block;padding:10px 9px;flex:0 0 auto;color:${BODY_COLOR};font-size:14px;line-height:1.75;text-align:left;vertical-align:top;overflow-wrap:break-word;word-break:normal;border-bottom:1px solid ${HAIRLINE};box-sizing:border-box;`,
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
    text = text.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, `<em style="font-style:italic;color:${INK};">$1</em>`);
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
  id: 'minimal-elegant',
  name: '静白',
  tagline: '暖调字色、克制留白、纯文字色高亮，安静的通用主力',
  description: '以暖调字色、深墨文字和留白为核心的极简长文版式。正文 16px 左对齐、行高 1.9，金句只用低饱和文字颜色强调，适合商业观察、品牌内容与日常长文。',
  suitableFor: ['通用长文', '商业观察', '品牌内容', '知识分享', '随笔'],
  meta: {
    primaryColor: INK,
    textColor: BODY_COLOR,
    darkMode: 'weui-var',
  },
  STYLES,
  decorations,
};
