const alignments = new Set(['left', 'center', 'right']);

export const cellAlignment = align => alignments.has(align) ? `text-align:${align};` : '';

export const tableStyles = {
  table: 'width:100%;table-layout:fixed;border-collapse:collapse;margin:18px 0;white-space:normal;',
  cell: 'border-bottom:1px solid #d8d5cf;padding:6px 8px;text-align:left;vertical-align:top;overflow-wrap:anywhere;',
  header: 'border-top:1px solid #d8d5cf;border-bottom:1px solid #a8a29a;font-weight:600;',
};
