# AI 画PCB Studio

这是一个面向嘉立创 EDA 专业版的 MVP 扩展，目标是把“大模型 API + 直接画 PCB 图案”这件事跑通。

## 现在能做什么

- 直接输入自然语言需求，让 AI 自动解析图像提示词、图层、位置和尺寸。
- 调用 OpenAI 兼容图片接口生成图像。
- 把位图交给嘉立创官方 `convertImageToComplexPolygon()` 转为复杂多边形。
- 通过 `pcb_PrimitiveImage.create()` 自动插入到当前 PCB。
- 也支持手动导入本地图像，再转成 PCB 图元。

## 典型流程

1. 在扩展面板里配置聊天模型和文生图接口。
2. 在“AI 直接制作”里输入一句话需求。
3. AI 先返回结构化参数。
4. 扩展自动生成图像并插入到 PCB。

例如：

```text
帮我画一个黑白机甲狐狸徽章，放到顶层丝印，宽 18mm，靠近原点，线条清晰，避免大面积纯黑。
```

## 快速开始

```bash
npm install
npm run build
```

构建完成后，会在 `dist/` 下生成：

- `index.js`
- `jlcpcb-ai-art-studio_v0.2.0.eext`

把 `.eext` 导入嘉立创 EDA 专业版即可安装。

## 推荐接口

### 聊天模型

- URL: 兼容 `/v1/chat/completions` 的地址
- Model: 例如 `gpt-4.1-mini`

### 文生图模型

- URL: 兼容 `/v1/images/generations` 的地址
- Model: 例如 `gpt-image-1`

如果图片接口需要额外字段，比如透明背景、质量参数、风格参数，可以填到“额外请求 JSON”里。

## 已知限制

- 当前目标是“AI 画 PCB 图案”，不是完整电路自动设计。
- `convertImageToComplexPolygon()` 在官方文档中标注为 BETA，复杂图可能转换慢或图元过重。
- 对于大面积铜皮艺术图，建议先从较小尺寸和简单图案开始。
- API Key 当前保存在扩展用户配置中，适合个人开发测试。

## 后续可扩展方向

- 让 AI 直接输出 SVG 或 polygon JSON，而不只是先生成位图。
- 增加“自动居中到板框”。
- 增加“先只生成预览，再由用户确认后插入”的双阶段模式。
