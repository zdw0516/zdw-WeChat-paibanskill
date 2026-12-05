---
name: zdw-WeChat-paibanskill
description: 微信公众号文章一条龙工作流 — 从原始文章（Markdown / Word）到排版到发布草稿箱。当用户说"把这篇文章发到公众号"、"排版并发布"、"公众号一条龙"、"帮我发篇公众号文章"、"照着这篇公众号的风格排我的文章"时必须使用。涵盖：文章解析 → 标题大纲建议 → 风格选择 → 排版方案确认 → 生成 HTML → 内容一致性校验 → 微信兼容校验 → 本地预览 → 图片上传 → 创建草稿。默认主风格为「墨线」；内置 10 套高级简约排版预设（含 4 套 Ryan-WeStudio 模板），支持复刻任意公众号文章的排版风格。
---

# zdw-WeChat-paibanskill

微信公众号文章全流程工作流 skill — 从一篇原始文章（Markdown / Word）开始，经过结构化、排版、校验、预览，最终发布到公众号草稿箱。

本 skill 是独立完整的工作流，包含从文章解析、排版、校验到发布的全部功能。排版引擎有两套：本地预设基于样式规则表 + 装饰生成函数；迁入的 Ryan-WeStudio 模板使用模板树渲染器。当前共 10 套精选预设（6 套本地 + 4 套 Ryan-WeStudio），默认主风格为「墨线」；全部围绕克制的黑白灰、留白、细线和杂志编辑感设计，也支持从模板 URL 复刻任意公众号文章的排版风格。发布阶段通过微信云托管服务调用公众号 API。

## 环境要求（首次使用）

排版渲染引擎（`scripts/render.js` + 预设）为纯 Node 标准库实现，内容校验脚本为纯 Python 标准库，均不依赖第三方包。但以下功能需要额外依赖，首次使用前请确认已安装：

| 功能 | 依赖 | 安装方式 |
|------|------|----------|
| Word 解析（`parse_docx.py`） | Node `mammoth`，或 Python `python-docx`（自动降级） | `npm install` 或 `pip install python-docx` |
| 图片上传 + 草稿创建（`upload_and_publish.py`） | Python `requests` | `pip install requests` |
| 复刻抓取/分析（`fetch_template.js`、`analyze_style.js`） | Node `cheerio`、`request-promise` | skill 目录下 `npm install` |
| SVG 装饰图转 PNG（`svg-to-png.js`） | Node `@resvg/resvg-js` 或 `sharp`，或系统 ImageMagick | `npm install` 或安装 ImageMagick；按 resvg → sharp → ImageMagick 自动降级 |

> [!tip] 缺依赖时的表现
> - `upload_and_publish.py` 缺 `requests`：启动即提示安装命令，不会裸报错
> - 复刻脚本缺 npm 包：提示「缺少依赖模块 … 请在 skill 目录执行 npm install」
> - SVG 转 PNG 全部渲染器缺失：报错并说明安装方式
> - 分发时 `node_modules/` 与运行时产物（`images-uploaded.json`、`draft-result.json` 等）不随 skill 分发，接收方按上表安装后功能完整

## 工作目录

每次任务创建一个独立工作目录，所有中间产物保存在这里方便追溯。

> [!tip] 权限提示
> 开始任务前，先创建工作目录的最上层（如 `/tmp/zdw-WeChat-paibanskill/<日期>-<时间>/`），一次性申请该目录的写权限，后续所有子目录文件都在里面操作，不用每次都弹权限申请。

默认路径：`/tmp/zdw-WeChat-paibanskill/<YYYYMMDD-HHMM>/`

目录结构：
```
01-input/source.md              原始文章
02-structured/structured.md     确认后的结构化 md（唯一真相源）
03-style/selected-preset.json   选定的风格信息
04-html/article-body.html       发布版 HTML（data-src）
04-html/article-preview.html    预览版 HTML（带一键复制排版正文按钮）
05-validation/                  校验日志
09-publish/                     发布产物（图片映射、最终 HTML、草稿结果）
```
复刻模式下 `03-style/clone-template/` 存放模板抓取和分析产物。

## 完整工作流（9 步）

| 步骤 | 内容 |
|------|------|
| 1 | 解析文章（md / word） |
| 2 | 小标题框架与高亮方案建议（只总结 H2/H3），输出引用块与高亮表确认 |
| 3 | 排版风格选择（`--list-presets` / 复刻） |
| 4 | 排版方案确认（风格 + 标题层级映射 + 结构） |
| 5 | 生成 HTML |
| 6 | 校验（内容一致性 + 微信兼容） |
| 7 | 本地预览，确认效果 |
| 8 | 图片上传 + 创建草稿 |
| 9 | 完成通知 |

每一步的具体操作、命令、输出格式，详见 `references/workflow-detail.md`。

白天预览页的「一键复制排版正文」按钮只复制文章区域，保留内联样式；按钮和预览页样式不会进入剪贴板或发布版 HTML。夜间预览只用于检查暗色效果，不能复制夜间模拟样式。复制后粘贴到公众号编辑器，并核对图片与最终显示效果。生成白天预览时不要省略这个按钮；发布版仍须保持无脚本、无 `<style>`。

第 2、4、7 步需要用户确认后才能继续。

查看全部预设：

```bash
node scripts/render.js --list-presets
```

`--preset <id>` 对本地预设和迁入模板完全一致，不需要区分引擎。

> [!tip] 发布前检查
> 第 8 步（发布）开始前，必须检查 `WECHAT_PUBLISHER_URL` 环境变量。未配置时，先发送部署文档链接引导用户部署微信云托管服务，再获取用户提供的域名写入 shell 配置文件（持久化）。详细流程见 `references/workflow-detail.md` 第 8 步「前置检查」。

## 复刻排版

当用户说"照着 XX 这篇公众号的风格排"时触发。

> [!caution] 复刻排版需要视觉能力
> 开始复刻前先告知用户：复刻需要分析模板的视觉风格，效果取决于模型是否有图片理解能力。复杂装饰的还原度可能有限。确认后再进入。

复刻流程（7 步）：
1. 抓取模板、归档原始图片并生成资产清单
2. 先审查图片标题/GIF/装饰候选，再分析 CSS 和强调色规则
3. 元素映射规划（md 元素 → 模板角色）
4. 在已有排版方案确认中同时确认：仅本次使用，或持久化到当前引用 Skill（通常推荐持久化）
5. 生成 cloned preset + 渲染
6. 生成关键元素并排视觉门禁，完成 L1 整体 → L2 关键元素 → L3 细节 → L4 边界验证
7. 通过语义内容、微信兼容和图片存在性校验

不要新增 `.skillman`、`.codex` 等环境专属同步选项。选择持久化时，保存到本次实际引用的 Skill 根目录 `scripts/presets/<id>/`；选择仅本次使用时，保留在任务工作目录。

详细步骤、分析方法、验证门禁、常见模式、踩坑清单，详见 `references/clone-guide.md`。

## 复制到公众号的排版兼容

- 文本段落优先显式设置字号、足够的像素行高与 `text-align:left/center/right`；正文不使用两端对齐，标题、来源说明、网址段也要覆盖。无单位行高在浏览器有效，但跨编辑器复制需要检查，不能只凭网页正常就宣称公众号验证通过。
- 使用 `render.js` 的复制按钮：只固化文字行高与对齐，优先写入 `text/html` / `text/plain`；回退时由 `copy` 事件写入同一份 HTML。不要直接依赖原生选区复制附加的计算样式，也不要把所有计算样式展开进正文。
- 检查内联 CSS 的 HTML 属性转义，尤其 font-family 的双引号。`base.js` 已对预设样式中的双引号做属性转义。
- 发生「内容结构检测」告警时，按 [复制排版故障排查](references/troubleshooting.md#复制后内容结构检测告警) 核对原 HTML、剪贴板和编辑器三层；未在公众号内复核时，明确标注只完成静态/本地检查。

## 手机端与中英混排规范

- 发布正文的根容器必须是 `width:100%; max-width:100%; min-width:0; box-sizing:border-box`，不得依赖固定宽度或横向滚动才能阅读；预览页 body 同样使用 `width:100%`、`overflow-x:hidden` 和移动端 viewport。
- **正文不设置任何背景色**：不要写 `background` / `background-color`，包括页面、引用、表格、代码块和高亮。文章底色交给微信原生背景，避免手机端接缝、白边、上下分块和夜间模式色块。左右内容留白统一用 `16px` 横向 `padding`。
- 正文、引用、标题、列表和表格单元格都要允许自然换行：优先使用 `white-space:normal; overflow-wrap:break-word; word-break:normal`。长 URL、邮箱、代码和连续英文标识可单独使用 `word-break:break-all`，普通正文不要硬拆英文单词。
- 英文或英文占比较高的段落不要使用 `text-align:justify`；渲染器应自动改为 `text-align:left`，并将装饰性的中文 `letter-spacing` 对英文段落归零，避免英文单词被拉开或错位。
- 中英混排使用带中文与拉丁字符的系统字体回退链；中文与英文/数字之间统一补一个半角空格，URL、邮箱、代码和连续英文标识内部不插空格；字号、行高使用显式像素值或不小于正文尺寸的单位行高。
- 正文默认不额外增加 `letter-spacing`；需要气质差异时只在小标题上做轻微字距。360px 窄屏要先保证日期、数字和固定词组不被拆开。
- Markdown 表格必须转换为内联样式的固定列布局：本地预设使用 `section` + `display:flex`，迁入模板使用内联样式的 `table` / `th` / `td`；表头、单元格和长文本均可换行，禁止把原始 `|`、`---` 直接输出成正文。表格线条统一为“顶线 + 表头下线 + 每行底线”，不要竖线和外框，表头字重统一 `600`。
- 图片说明和图注必须与正文同向左对齐；12px 图注与微信原生底色的对比度不得低于 `4.5:1`，不能用过浅的灰色。
- 白天预览中的本地图片应内嵌为 data URI，发布版仍使用 `data-src`，这样本地预览不依赖浏览器对同目录图片的读取权限，也不改变公众号上传流程。

## 硬约束

- 不改写、不增删、不重排文章内容，除非用户明确要求
- 所有样式必须是内联样式（`style="..."`），不能用 `<style>` 标签或 class
- 发布版图片用 `data-src`（微信懒加载规范）
- 不用黑名单标签：`<script>`, `<style>`, `<iframe>`, `<form>`, `<svg>`, `<ul>`, `<ol>`, `<li>` 等
- 不用黑名单 CSS：`position: fixed/sticky`, `float`, `z-index`, `filter` 等（relative/absolute 尽量少用，优先 flex 布局）
- **装饰图形一律转 PNG**：SVG 只作为设计源文件，输出到 HTML 必须是 PNG 图片（走图片上传流水线），公众号不支持 inline SVG 和 base64 SVG
- **列表一律用 section + 内联符号**：不要用 `<ul>/<ol>/<li>`，公众号会强制显示默认列表符号导致样式错乱
- **无背景色优先**：正文不写任何 `background` / `background-color`，夜间交给微信原生背景。需要区分区块时只用边框、细线、字号、字重和留白，不用底色。规则详见 `references/style-presets.md`「背景与夜间模式规范」
- **手机端与中英混排**：遵守上方「手机端与中英混排规范」；尤其不能让固定宽度、两端对齐、字间距或长英文/URL造成横向溢出。
- **手机端无接缝**：文章根容器不设背景色，正文由微信原生背景连续覆盖；不能出现自绘色块、白色边条或上下分块。预览页 body 的中性白/深色只用于本地查看，不进入正文 HTML。
- `#` 仅作为文章标题元数据，不进入正文；正文从 `##` 开始，只保留 H2/H3 小标题
- 小标题建议 8–12 字，最多 14 字；过长时优先在逗号、分号、冒号或句号后按语义断行，不拆词、不把标点留在行首
- 所有预设的正文、引用和表格左对齐，首行不缩进；学术论文也不例外
- 高亮严格执行 `references/highlight-rules.md`：只标判断句，不标事实、叙事和操作步骤；默认只改变文字颜色，`ink-chapter` 允许 `600` 字重增强，其他预设保持原字重；禁止 `700` 加粗、背景色、下划线、边框或 padding。高亮色与正文色的 RGB 欧氏距离须 `≥35`，且浅色模式下与微信原生底色对比度 `≥4.5:1`；夜间模式只要求仍能读清
- 需要用户确认的步骤（第 2、4、7 步），等用户明确答复后才继续

## 预设包结构

每个具体预设都是 `scripts/presets/<preset-id>/` 下的独立包，入口统一为 `index.js`。与该预设绑定的 SVG、PNG、GIF、生成脚本和说明文档放在同一包内，避免所有预设共享一个全局素材目录。

```text
scripts/presets/<preset-id>/
├── index.js
├── assets/       # 可选：只放不可变源素材或预渲染成品，不放运行时缓存
├── svg/          # 可选：SVG 设计源
├── font-policy.json # SVG 含文字时必需：字体可移植策略
└── README.md     # 可选：复杂预设的使用说明
```

`scripts/presets/base.js` 是本地预设的公共渲染引擎，`scripts/presets/index.js` 是预设注册器，两者不属于具体预设包。

精选保留的 4 套 Ryan-WeStudio 模板放在 `scripts/westudio/templates/presets/<id>/`，由 `scripts/westudio/render.mjs` 渲染；元数据在 `scripts/westudio/preset-manifest.js`，可用 `node scripts/westudio/generate-preset-manifest.mjs` 重新生成。它们与本地预设共用 `render.js`、预览、校验和发布流程。

## 资源索引

| 分类 | 文件 | 作用 |
|------|------|------|
| 工作流 | `references/workflow-detail.md` | 9 步工作流详细操作指南 |
| 高亮 | `references/highlight-rules.md` | 高亮选句角色、数量密度、排除项与验收标准 |
| 复刻 | `references/clone-guide.md` | 复刻排版完整指南（7 步流程 + 四级门禁 + 模式速查） |
| 预设 | `references/style-presets.md` | 内置预设风格详细说明（含夜间模式适配规范） |
| 排错 | `references/troubleshooting.md` | 常见问题、错误码、避坑要点 |
| 渲染 | `scripts/render.js` | 渲染入口：md + preset → HTML（支持 `--output-dark-preview` 夜间预览） |
| 渲染 | `scripts/westudio/render.mjs` | 精选 Ryan-WeStudio 模板渲染器（4 套模板） |
| 夜间模拟 | `scripts/utils/dark-preview.js` | 按微信 mp-darkmode 算法生成夜间模式预览 |
| 引擎 | `scripts/presets/base.js` | 渲染引擎公共骨架 |
| 校验 | `scripts/compare_visible_text.py` | 内容一致性校验 |
| 校验 | `scripts/validate_wechat_html.py` | 微信兼容校验 |
| 校验 | `scripts/check_images.py` | 图片存在性校验 |
| 发布 | `scripts/upload_and_publish.py` | 图片上传 + 草稿创建（HTTP 调用云托管 API） |
| 复刻 | `scripts/clone/fetch_template.js` | 抓取模板文章 |
| 复刻 | `scripts/clone/asset_inventory.js` | 图片资产盘点与图片标题候选识别 |
| 复刻 | `scripts/clone/analyze_style.js` | 样式自动分析 |
| 复刻 | `scripts/clone/build_visual_review.js` | 生成关键元素并排视觉门禁 |
| 复刻 | `scripts/clone/check_svg_fonts.js` | 检查 SVG 文字字体策略 |
| 输入 | `scripts/parse_docx.py` | Word → Markdown 解析 |
