const sans = '"Optima","PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif';
const bodySans = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei",-apple-system,BlinkMacSystemFont,sans-serif';
const serif = '"Times New Roman","Songti SC","STSong",Georgia,serif';
const ink = '#20201e';
const body = '#33312e';
const muted = '#77736c';
const line = '#d8d5cf';

const text = (tag, style) => [tag, style, ['$text'], {}];
const decoration = (tag, style, children = []) => [tag, style, children, { 'data-decorative': 'true', 'aria-hidden': 'true' }];

const paragraph = `font-family:${bodySans};font-size:16px;line-height:30.4px;letter-spacing:0;color:${body};text-indent:0;text-align:left;overflow-wrap:break-word;word-break:normal;font-weight:400`;
const listBase = `font-family:${bodySans};font-size:16px;line-height:30.4px;letter-spacing:0;color:${body};text-indent:0;text-align:left;overflow-wrap:break-word;word-break:normal;display:flex;align-items:baseline;font-weight:400`;

const main = {
  paragraph: text('p', `${paragraph};margin:0 0 18px`),
  paragraphLast: text('p', `${paragraph};margin:0`),
  h2: ['section', 'margin:40px 0 18px', [
    decoration('span', `display:block;margin:0 0 2px;font-family:${serif};font-size:34px;line-height:1;font-style:italic;letter-spacing:.03em;color:${muted}`, ['$chapterNumber:2']),
    text('p', `margin:0;font-family:${sans};font-size:19px;line-height:1.45;font-weight:700;letter-spacing:.02em;text-align:left;color:${ink};text-indent:0;overflow-wrap:break-word;word-break:normal;text-wrap:balance`),
  ], {}],
  h3: ['section', 'margin:26px 0 10px', [
    text('p', `margin:0;font-family:${sans};font-size:17px;line-height:1.55;font-weight:700;letter-spacing:.02em;text-align:left;color:${ink};text-indent:0;overflow-wrap:break-word;word-break:normal;text-wrap:balance`),
  ], {}],
  h4: ['section', 'margin:26px 0 10px', [
    text('p', `margin:0;font-family:${sans};font-size:16px;line-height:1.5;font-weight:700;letter-spacing:.2px;text-align:left;color:${ink};text-indent:0;overflow-wrap:break-word;word-break:normal`),
  ], {}],
  image: ['img', 'display:block;width:100%;max-width:100%;height:auto;margin:28px auto 8px', [], { src: '$image' }],
  divider: ['section', 'height:24px;margin:0', [], {}],
  list: ['section', 'margin:20px 0 26px', ['$children'], {}],
  steps: ['section', 'margin:20px 0 26px', ['$children'], {}],
  listItem: ['section', `${listBase};margin:0 0 10px`, [
    decoration('span', `min-width:26px;flex:none;color:#97928a;letter-spacing:0;text-align:left`, ['—']),
    ['span', 'display:block;flex:1;min-width:0', ['$text'], {}],
  ], {}],
  listItemLast: ['section', `${listBase};margin:0`, [
    decoration('span', `min-width:26px;flex:none;color:#97928a;letter-spacing:0;text-align:left`, ['—']),
    ['span', 'display:block;flex:1;min-width:0', ['$text'], {}],
  ], {}],
  stepsItem: ['section', `${listBase};margin:0 0 10px`, [
    decoration('span', `min-width:26px;flex:none;color:${muted};font-family:${serif};font-size:13px;letter-spacing:0;text-align:left`, ['$itemNumber', '.']),
    ['span', 'display:block;flex:1;min-width:0', ['$text'], {}],
  ], {}],
  stepsItemLast: ['section', `${listBase};margin:0`, [
    decoration('span', `min-width:26px;flex:none;color:${muted};font-family:${serif};font-size:13px;letter-spacing:0;text-align:left`, ['$itemNumber', '.']),
    ['span', 'display:block;flex:1;min-width:0', ['$text'], {}],
  ], {}],
};

const quoteParagraph = `${paragraph};font-size:16px;line-height:29px;color:#57534d;margin:0 0 10px`;
const quote = {
  ...main,
  paragraph: text('p', quoteParagraph),
  paragraphLast: text('p', `${quoteParagraph};margin:0`),
  h2: main.h3,
  h3: main.h4,
};

export default {
  id: 'ink-chapter',
  name: '墨线',
  category: 'original',
  description: '大号墨灰章节号、左对齐小标题、满宽证据图与暖灰细线表格，适合深度长文和访谈。',
  suitableFor: ['深度长文', '商业观察', '访谈', '随笔', '分章教程'],
  layout: { pageMargin: 16, panel: null },
  tokens: {
    outer: `font-family:${bodySans};font-size:16px;line-height:30.4px;letter-spacing:.02em;color:${body};text-indent:0;text-align:left;overflow-wrap:break-word;word-break:normal;font-weight:400;box-sizing:border-box;padding-top:18px;padding-bottom:34px`,
    inline: {
      strong: `font-weight:700;color:${ink}`,
      headingStrong: `font-weight:700;color:${ink}`,
      em: `font-style:italic;color:${ink}`,
      link: 'color:#3f5e7a;text-decoration:underline;text-underline-offset:2px',
      highlight: `color:#a33a2e;font-weight:600;text-decoration:none;padding:0;border-radius:0`,
    },
    numbered: [2],
    containers: {
      quote: [['section', 'margin:30px 0;padding:5px 0 5px 16px;border-left:1px solid #b8b2a8', ['$children'], {}], null],
      card: [['section', 'margin:0 0 26px', ['$children'], {}], null],
    },
    roles: { main, quote, card: main, quotedCard: quote },
    blocks: {
      caption: `margin:8px 0 24px;color:#6b6760;font-size:12px;line-height:1.7;letter-spacing:.2px;text-align:left`,
      codeBlock: `font-family:Consolas,Monaco,monospace;font-size:13px;line-height:1.8;margin:22px 0;padding:16px;border:1px solid var(--weui-FG-3,#e5e5e5);color:#3a3834`,
      table: 'width:100%;border-collapse:collapse;table-layout:fixed;margin:26px 0;font-size:14px;line-height:1.7',
      tableCell: `padding:10px 9px;border-bottom:1px solid ${line};vertical-align:top;text-align:left;overflow-wrap:break-word;word-break:normal;color:${body}`,
      tableHeader: `padding:10px 9px;border-top:1px solid ${line};border-bottom:1px solid #a8a29a;color:${ink};font-weight:600;text-align:left`,
    },
  },
  capabilities: ['fontSize', 'color', 'borderColor', 'borderWidth', 'pageMargin', 'card', 'table'],
  provenance: { reference: 'https://mp.weixin.qq.com/s/-SPwxM6TV2MVqwyaIfTQOA', assets: {} },
};
