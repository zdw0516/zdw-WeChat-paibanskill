const assert = require('assert');
const { buildPreviewDocument, extractPageBackground } = require('./render');
const { simulateDark } = require('./utils/dark-preview');

const NO_BG = '<section style="width:100%;padding-left:16px;padding-right:16px">正文</section>';

assert.strictEqual(extractPageBackground(NO_BG, '#ffffff'), '#ffffff');
assert.strictEqual(extractPageBackground(NO_BG, '#191919'), '#191919');

const preview = buildPreviewDocument(NO_BG, '预览');
assert(/body\s*\{[^}]*margin:\s*0;/s.test(preview), 'preview body must remove the old outer margin');
assert(/body\s*\{[^}]*padding:\s*0;/s.test(preview), 'preview body must not create white side gutters');
assert(/body\s*\{[^}]*background:\s*#fff;/s.test(preview), 'preview body must use the neutral preview background');
assert(/\.copy-toolbar\s*\{[^}]*padding:\s*20px 16px 0;/s.test(preview), 'toolbar needs its own mobile gutter');
assert(/#wechat-article-content\s*\{[^}]*max-width:\s*680px;/s.test(preview), 'article column should keep a readable desktop width');

const darkPreview = buildPreviewDocument(NO_BG, '夜间预览', true);
assert(/body\s*\{[^}]*background:\s*#191919;/s.test(darkPreview), 'dark preview must use the neutral dark preview background');

const simulated = simulateDark(
  '<section style="font-family:&quot;PingFang SC&quot;,sans-serif;font-size:16px;color:#333">正文</section>'
);
assert(/font-family:\s*&quot;PingFang SC&quot;/, 'dark mode must preserve quoted font-family declarations');
assert(!/background(?:-color)?\s*:/i.test(simulated), 'dark mode must not add background declarations');

console.log('PASS no-background preview continuity');
