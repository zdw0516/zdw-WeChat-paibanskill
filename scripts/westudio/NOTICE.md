# Vendored Ryan-WeStudio layout engine

The files under `scripts/westudio/` are adapted from the open-source
[Ryan-WeStudio](https://github.com/RyanChen1997/ryan-westudio) project
(version 0.1.8, ISC license). They provide the template renderer and the four
curated layouts retained by `zdw-WeChat-paibanskill`.

Adaptations made for this skill:

- Rendering is driven by this skill's Markdown input instead of the editor's
  ProseMirror document.
- The editor-only Tiptap table extension is replaced by the small
  `core/table.mjs` style helper.
- Preview, publication, validation and image-upload behavior remains owned by
  `zdw-WeChat-paibanskill`.
