import ceramicExhibition from './presets/ceramic-exhibition/index.mjs';
import cinnabarChapters from './presets/cinnabar-chapters/index.mjs';
import blueRule from './presets/seneasy-blue-rule/index.mjs';
import inkChapter from './presets/ink-chapter/index.mjs';

export const templates = Object.freeze([
  ceramicExhibition, cinnabarChapters, blueRule, inkChapter,
]);
const byId = new Map(templates.map(template => [template.id, template]));
if (byId.size !== templates.length) throw new Error('模板 ID 重复');
export const DEFAULT_TEMPLATE_ID = inkChapter.id;
export const TECH_TEMPLATE_ID = inkChapter.id;

export function getTemplate(id) {
  const template = byId.get(id);
  if (!template) throw new Error(`未知模板: ${id}`);
  return template;
}

// Fallback applies to saved projects, never to explicit template selection.
export function replacementTemplateId(id) {
  if (byId.has(id)) return undefined;
  if (id === 'user-ink-chapter') return inkChapter.id;
  return DEFAULT_TEMPLATE_ID;
}

export function recommendTemplate(markdown) {
  return /科技|商业|商务|人工智能|\bAI\b/i.test(markdown) ? TECH_TEMPLATE_ID : DEFAULT_TEMPLATE_ID;
}
