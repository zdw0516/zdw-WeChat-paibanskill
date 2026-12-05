const sans = '"Optima","PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif';
const bodySans = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei",-apple-system,BlinkMacSystemFont,sans-serif';
const serif = '"Times New Roman","Songti SC","STSong",Georgia,serif';
const ink = '#263747';
const body = '#3d444c';
const muted = '#727d88';
const blue = '#4a6785';
const line = '#dfe4e8';

const text = (tag, style) => [tag, style, ['$text'], {}];
const decoration = (tag, style, children = []) => [tag, style, children, { 'data-decorative': 'true', 'aria-hidden': 'true' }];

const paragraph = `font-family:${bodySans};font-size:16px;line-height:30.4px;letter-spacing:0;color:${body};text-indent:0;text-align:left;overflow-wrap:break-word;word-break:normal;font-weight:400`;
const listBase = `font-family:${bodySans};font-size:16px;line-height:30.4px;letter-spacing:0;color:${body};text-indent:0;text-align:left;overflow-wrap:break-word;word-break:normal;display:flex;align-items:baseline;font-weight:400`;

const main = {
  paragraph: text('p', `${paragraph};margin:0 0 18px`),
  paragraphLast: text('p', `${paragraph};margin:0`),
  h2: ['section', 'margin:42px 0 16px', [
    text('p', `margin:0;font-family:${sans};font-size:20px;line-height:1.5;font-weight:600;letter-spacing:.02em;text-align:left;color:${blue};text-indent:0;overflow-wrap:break-word;word-break:normal;text-wrap:balance`),
  ], {}],
  h3: ['section', 'margin:28px 0 10px', [
    text('p', `margin:0;font-family:${sans};font-size:18px;line-height:1.6;font-weight:600;letter-spacing:.02em;text-align:left;color:${blue};text-indent:0;overflow-wrap:break-word;word-break:normal;text-wrap:balance`),
  ], {}],
  h4: ['section', 'margin:24px 0 10px', [
    text('p', `margin:0;font-family:${sans};font-size:16px;line-height:1.55;font-weight:600;letter-spacing:.2px;text-align:left;color:${ink};text-indent:0;overflow-wrap:break-word;word-break:normal`),
  ], {}],
  image: ['img', 'display:block;width:100%;max-width:100%;height:auto;margin:28px 0 10px;box-sizing:border-box', [], { src: '$image' }],
  divider: ['section', 'height:24px;margin:0', [], {}],
  list: ['section', 'margin:20px 0 26px', ['$children'], {}],
  steps: ['section', 'margin:20px 0 26px', ['$children'], {}],
  listItem: ['section', `${listBase};margin:0 0 10px`, [
    decoration('span', `min-width:24px;flex:none;color:#93a8bb;font-size:13px;letter-spacing:0;text-align:left`, ['—']),
    ['span', 'display:block;flex:1;min-width:0', ['$text'], {}],
  ], {}],
  listItemLast: ['section', `${listBase};margin:0`, [
    decoration('span', `min-width:24px;flex:none;color:#93a8bb;font-size:13px;letter-spacing:0;text-align:left`, ['—']),
    ['span', 'display:block;flex:1;min-width:0', ['$text'], {}],
  ], {}],
  stepsItem: ['section', `${listBase};margin:0 0 10px`, [
    decoration('span', `min-width:25px;flex:none;color:${blue};font-family:${serif};font-size:13px;letter-spacing:0;text-align:left`, ['$itemNumber', '.']),
    ['span', 'display:block;flex:1;min-width:0', ['$text'], {}],
  ], {}],
  stepsItemLast: ['section', `${listBase};margin:0`, [
    decoration('span', `min-width:25px;flex:none;color:${blue};font-family:${serif};font-size:13px;letter-spacing:0;text-align:left`, ['$itemNumber', '.']),
    ['span', 'display:block;flex:1;min-width:0', ['$text'], {}],
  ], {}],
};

const quoteParagraph = `${paragraph};font-size:16px;line-height:29px;color:#5d6874;margin:0 0 10px`;
const quote = {
  ...main,
  paragraph: text('p', quoteParagraph),
  paragraphLast: text('p', `${quoteParagraph};margin:0`),
  h2: main.h3,
  h3: main.h4,
};

export default {
  id: 'seneasy-blue-rule',
  name: '澄蓝细线',
  category: 'original',
  description: '雾蓝小标题、宽松留白与纯文字色高亮，干净的知识稿版式。',
  suitableFor: ['教程', '知识稿', '方法论文', '产品说明', '长文'],
  layout: { pageMargin: 16, panel: null },
  tokens: {
    outer: `font-family:${bodySans};font-size:16px;line-height:30.4px;letter-spacing:.02em;color:${body};text-indent:0;text-align:left;overflow-wrap:break-word;word-break:normal;font-weight:400;box-sizing:border-box;padding-top:18px;padding-bottom:34px`,
    inline: {
      strong: `font-weight:600;color:${ink}`,
      headingStrong: `font-weight:600;color:${blue}`,
      em: `font-style:normal;color:${blue}`,
      link: `color:${blue};text-decoration:underline;text-underline-offset:2px`,
      highlight: `color:#3f5f7a;font-weight:inherit;text-decoration:none;padding:0;border-radius:0`,
    },
    numbered: [2],
    containers: {
      quote: [['section', `margin:32px 0;padding:5px 0 5px 18px;border-left:1px solid ${blue}`, ['$children'], {}], null],
      card: [['section', 'margin:0 0 26px', ['$children'], {}], null],
    },
    roles: { main, quote, card: main, quotedCard: quote },
    blocks: {
      caption: `margin:8px 0 24px;color:#5f6a75;font-size:12px;line-height:1.7;letter-spacing:.2px;text-align:left`,
      codeBlock: `font-family:Consolas,Monaco,monospace;font-size:13px;line-height:1.8;margin:22px 0;padding:16px;border:1px solid var(--weui-FG-3,#e5e5e5);color:#46515d`,
      table: 'width:100%;border-collapse:collapse;table-layout:fixed;margin:26px 0;font-size:14px;line-height:1.7',
      tableCell: `padding:10px 8px;border-bottom:1px solid ${line};vertical-align:top;text-align:left;overflow-wrap:break-word;word-break:normal;color:${body}`,
      tableHeader: `padding:10px 8px;border-top:1px solid ${line};border-bottom:1px solid ${line};color:${blue};font-weight:600;text-align:left`,
    },
  },
  capabilities: ['fontSize', 'color', 'borderColor', 'borderWidth', 'pageMargin', 'card', 'table'],
  provenance: { reference: '', assets: {} },
};
