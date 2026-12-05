import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { templates } from './templates/registry.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const categories = JSON.parse(fs.readFileSync(path.join(ROOT, 'templates', 'gallery-categories.json'), 'utf8'));
const labels = categories.labels;
const suitable = {
  formal: ['企业政务', '行业分析', '正式报告', '商务沟通'],
  minimal: ['知识分享', '日常随笔', '方法论', '职场干货'],
};
const taglines = {
  'ceramic-exhibition': '暖陶字色、克制的青灰细节与艺廊留白，安静克制',
  'cinnabar-chapters': '宋体标题配少量朱砂红，安静而有签名感的长文',
  'seneasy-blue-rule': '雾蓝小标题、宽松留白与纯文字色高亮，干净的知识稿',
  'ink-chapter': '大号墨灰章号、满宽证据图与暖灰细线表格，克制的编辑感',
};

const entries = templates.map(template => {
  const category = categories.assignments[template.id] || 'minimal';
  const generic = /wechat-paiban 原版排字与装饰/.test(template.description || '');
  return [template.id, {
    id: template.id,
    name: template.name,
    tagline: taglines[template.id] || (generic ? `${labels[category]}排版 · ${template.name}` : template.description),
    description: template.description,
    suitableFor: template.suitableFor || suitable[category],
    meta: {
      source: 'westudio',
      category,
      categoryLabel: labels[category],
      darkMode: 'weui-var',
    },
    engine: 'westudio',
    westudioId: template.id,
  }];
});

const lines = [
  '// Generated from the vendored Ryan-WeStudio 0.1.8 template registry.',
  '// Re-run node scripts/westudio/generate-preset-manifest.mjs after adding templates.',
  'module.exports = {',
  ...entries.map(([id, value]) => `  ${JSON.stringify(id)}: ${JSON.stringify(value, null, 4).replace(/\n/g, '\n  ')},`),
  '};',
  '',
];

const target = path.join(ROOT, 'preset-manifest.js');
fs.writeFileSync(target, lines.join('\n'));
console.log(`wrote ${entries.length} templates to ${path.relative(ROOT, target)}`);
