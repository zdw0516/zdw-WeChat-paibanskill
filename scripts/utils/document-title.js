function stripInlineMarkdown(text) {
  return String(text || '')
    .replace(/!\[\[(.*?)\]\]/g, '')
    .replace(/!\[(.*?)\]\(.*?\)/g, '')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/==(.+?)==/g, '$1')
    .trim();
}

function readFrontmatterTitle(markdown) {
  const lines = String(markdown || '').replace(/\r\n?/g, '\n').split('\n');
  if (lines[0]?.trim() !== '---') return '';
  for (let index = 1; index < lines.length; index++) {
    const line = lines[index].trim();
    if (line === '---') return '';
    const match = line.match(/^title\s*:\s*(.*)$/);
    if (match) return stripInlineMarkdown(match[1].replace(/^["']|["']$/g, ''));
  }
  return '';
}

function extractDocumentTitle(markdown) {
  const frontmatterTitle = readFrontmatterTitle(markdown);
  if (frontmatterTitle) return frontmatterTitle;
  const lines = String(markdown || '').replace(/\r\n?/g, '\n').split('\n');
  for (const line of lines) {
    const match = line.trim().match(/^#\s+(.+?)\s*#*$/);
    if (match) return stripInlineMarkdown(match[1]);
  }
  return '';
}

module.exports = { extractDocumentTitle, stripInlineMarkdown };
