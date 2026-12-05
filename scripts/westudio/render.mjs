import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderArticle } from './render/article.mjs';
import { getTemplate } from './templates/registry.mjs';
import { markdownToDoc } from './markdown-to-doc.mjs';
import { normalizeMixedTypographyHtml } from '../utils/mixed-typography.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE_ROOT = path.join(ROOT, 'templates', 'presets');
const MOBILE_ROOT =
  'width:100%; max-width:100%; min-width:0; box-sizing:border-box; overflow-x:hidden; ' +
  'overflow-wrap:break-word; word-break:normal; text-size-adjust:100%; -webkit-text-size-adjust:100%;';

function templateAsset(templateId, role) {
  const template = getTemplate(templateId);
  const asset = template.provenance?.assets?.[role];
  if (!asset?.path) return '';
  return path.join(TEMPLATE_ROOT, templateId, asset.path);
}

function findLocalImage(src, assetDirs) {
  if (!src || /^(?:https?:|data:|blob:)/i.test(src)) return src;
  const candidates = [src, path.resolve(src), ...assetDirs.map(dir => path.resolve(dir, src))];
  return candidates.find(candidate => fs.existsSync(candidate)) || src;
}

function stripImageSrc(html) {
  return html.replace(/<img\b([^>]*)>/gi, (match, attrs) => {
    if (!/\bdata-src\s*=/.test(attrs)) return match;
    return `<img${attrs.replace(/\s+src\s*=\s*"[^"]*"/i, '').replace(/\s+src\s*=\s*'[^']*'/i, '')}>`;
  });
}

function normalizeLineHeights(html) {
  return html.replace(/style="([^"]*)"/g, (match, css) => {
    const fonts = [...css.matchAll(/font-size\s*:\s*([\d.]+)px/gi)];
    const lines = [...css.matchAll(/line-height\s*:\s*([\d.]+)(px|em|%)?/gi)];
    const font = fonts.at(-1);
    const line = lines.at(-1);
    if (!font || !line || line[2] === 'px') return match;
    const size = parseFloat(font[1]);
    const value = parseFloat(line[1]);
    if (!Number.isFinite(size) || !Number.isFinite(value)) return match;
    const px = line[2] === '%' ? size * value / 100 : size * value;
    return `style="${css.replace(line[0], `line-height:${px.toFixed(2)}px`)}"`;
  });
}

export function buildWestudioDoc(markdown, templateId, options = {}) {
  return markdownToDoc(markdown, templateId, options);
}

export function renderWestudio(markdown, templateId, options = {}) {
  const { useLocalImgPath = false, assetDirs = [], headingOffset = 0, title = '' } = options;
  const doc = buildWestudioDoc(markdown, templateId, { headingOffset, title });
  const assetDirsAbs = assetDirs.map(dir => path.resolve(dir));
  const templateDir = path.join(TEMPLATE_ROOT, templateId);

  const resolveImage = src => {
    if (typeof src !== 'string') return src;
    if (src.startsWith('template:')) {
      const [, id, role] = src.split(':');
      return templateAsset(id, role) || src;
    }
    if (src.startsWith('asset:')) {
      const local = path.join(templateDir, src.slice(6));
      return fs.existsSync(local) ? local : src;
    }
    return useLocalImgPath ? findLocalImage(src, assetDirsAbs) : src;
  };

  const article = renderArticle(doc, resolveImage);
  const html = normalizeLineHeights(`<section style="${MOBILE_ROOT}">\n${article}\n</section>`);
  return normalizeMixedTypographyHtml(useLocalImgPath ? html : stripImageSrc(html));
}

export function listWestudioTemplates() {
  return getTemplateIds().map(id => {
    const template = getTemplate(id);
    return {
      id: template.id,
      name: template.name,
      description: template.description,
      category: template.category,
      suitableFor: template.suitableFor || [],
    };
  });
}

function getTemplateIds() {
  return fs.readdirSync(TEMPLATE_ROOT, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name);
}
