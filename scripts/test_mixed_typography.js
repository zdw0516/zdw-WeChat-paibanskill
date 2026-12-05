const assert = require('assert');
const { addCjkLatinSpaces, normalizeMixedTypographyHtml } = require('./utils/mixed-typography');
const { insertHeadingBreak } = require('./utils/heading-layout');

assert.strictEqual(
  addCjkLatinSpaces('中文English混合，2025年1月1日，ASIN之前。'),
  '中文 English 混合，2025 年 1 月 1 日，ASIN 之前。'
);

assert.strictEqual(
  normalizeMixedTypographyHtml('<p>中文<strong>English</strong>混合</p>'),
  '<p>中文 <strong>English</strong> 混合</p>'
);

assert.strictEqual(
  normalizeMixedTypographyHtml('<p>访问https://example.com/中文，然后联系test@example.com。</p>'),
  '<p>访问 https://example.com/中文，然后联系 test@example.com。</p>'
);

assert.strictEqual(
  normalizeMixedTypographyHtml('<p><code>中文English</code>之后</p>'),
  '<p><code>中文English</code>之后</p>'
);

assert.strictEqual(
  normalizeMixedTypographyHtml('<p>中文<em>English</em>混合</p>'),
  '<p>中文 <em>English</em> 混合</p>'
);

assert.strictEqual(
  insertHeadingBreak('一封邮件，把两年的账翻了出来', '<br>'),
  '一封邮件，把两年的账翻了出来'
);

assert.strictEqual(
  insertHeadingBreak('最危险的人，是还没收到邮件的人', '<br>'),
  '最危险的人，<br>是还没收到邮件的人'
);

assert.strictEqual(
  insertHeadingBreak('他说：“先活下去。”然后呢，再谈增长', '<br>'),
  '他说：“先活下去。”<br>然后呢，再谈增长'
);

assert.strictEqual(
  insertHeadingBreak('真的还有机会吗？也许下一封邮件才是答案', '<br>'),
  '真的还有机会吗？<br>也许下一封邮件才是答案'
);

console.log('PASS mixed typography normalization');
