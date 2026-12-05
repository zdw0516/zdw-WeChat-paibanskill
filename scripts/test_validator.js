#!/usr/bin/env node
const assert = require('assert');
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const VALIDATOR = path.join(__dirname, 'validate_wechat_html.py');
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'wechat-validator-test-'));

function validate(name, html) {
  const file = path.join(tempRoot, `${name}.html`);
  fs.writeFileSync(file, html);
  return spawnSync('python3', [VALIDATOR, file], { encoding: 'utf8' });
}

function assertPass(name, html) {
  const result = validate(name, html);
  assert.strictEqual(result.status, 0, `${name} should pass\n${result.stdout}\n${result.stderr}`);
}

function assertFail(name, html, pattern) {
  const result = validate(name, html);
  assert.notStrictEqual(result.status, 0, `${name} should fail`);
  assert(pattern.test(result.stdout), `${name} should report ${pattern}\n${result.stdout}`);
}

try {
  assertPass('good', '<section><p style="text-align:left; text-indent:0; font-size:16px; line-height:1.8">正文</p><table style="border-collapse:collapse"><tr><th style="padding:4px; border-top:1px solid #ccc; border-bottom:1px solid #ccc; font-weight:600; text-align:left">字段</th></tr><tr><td style="padding:4px; border-bottom:1px solid #ccc; text-align:left">内容</td></tr></table></section>');
  assertFail('justify', '<p style="text-align:justify">正文</p>', /text-align:justify/);
  assertFail('h1', '<h1 style="text-align:left">标题</h1>', /正文禁止 H1/);
  assertFail('indent', '<p style="text-align:left; text-indent:2em">正文</p>', /正文必须左对齐且不缩进/);
  assertFail('table-vertical', '<table><tr><th style="border-top:1px solid #ccc;border-bottom:1px solid #ccc;font-weight:600;border-left:1px solid #ccc;text-align:left">字段</th></tr></table>', /表格禁止竖线/);
  assertFail('table-header-weight', '<table><tr><th style="border-top:1px solid #ccc;border-bottom:1px solid #ccc;font-weight:700;text-align:left">字段</th></tr></table>', /表头字重必须为 600/);
  console.log('PASS validator hard constraints');
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}
