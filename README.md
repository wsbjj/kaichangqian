# 开场前｜校园演出感官预告卡

观众可以在赴演前标记在意的声光类型，获得受影响较少的座位推荐，并按节目预览覆盖情况；时间线完整保留每段节目并逐段标注「与你有关」，由观众自行标记想看、跳过或待定。主办方可编辑礼堂与节目，预览并生成只读观演卡。首页默认展示四段虚构的「冬夜校园晚会」。

## 在线体验

公网地址：[https://kaichangqian-sfp6q82o54l.qoder.zone](https://kaichangqian-sfp6q82o54l.qoder.zone)。无需登录，打开即可点座位、切节目、看时间线；只读观演卡链接在其他设备上也能打开。

## 本地启动

需要 **Node.js 24 LTS** 和 npm。已安装 nvm 的话，可在项目目录运行 `nvm use` 选择 `.nvmrc` 指定的版本。在包含 `package.json` 的目录运行：

```bash
node --version
npm ci
npm run dev
```

打开 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。如果默认端口已被占用，以终端打印的实际地址为准。

```bash
npm run test    # 业务规则、草稿和快照测试
npm run build   # TypeScript 检查并构建到 dist/
```

## 体验一遍

首页的礼堂图可按节目查看音响和灯光覆盖。点选座位可以查看覆盖到该座的设备；进入「主办方编辑」可以调整座位布局、设备位置、朝向、覆盖距离和张角，观察座位颜色实时变化。设备可按节目启用，礼堂设置随草稿和只读链接保存。覆盖范围为主办方在平面图上的标注，座位选择仅用于参考。

在「我在意」勾选突发强声或闪光后，礼堂会标出受影响较少的推荐座位，时间线会逐段标注与你有关的节目，但不会隐藏任何节目。每段节目都可以标记想看、跳过或待定，汇总在「我的观演计划」；跳过的节目不参与座位推荐。座位详情会列出该座位整场相关节目与覆盖设备。

示例礼堂标有两侧窗户、左侧／右侧／后场出口和前后区顶灯。主办方可在「窗户与出口」中打开或关闭各处标记，可以添加顶灯并调整灯位、覆盖半径和启用节目。示例设施位置为虚构。

在样例、主办方预览或只读页点击「导出卡通卡片」，可以预览并下载 PNG。图片包含当前节目下的礼堂覆盖、选中的座位、完整节目时间线和安静区等信息；生成过程在浏览器本地完成。

「开场前，一眼看重点」会分别提取突发强声、闪光待确认和可重新入场的时段。主办方可补充开放入场时间、到场路线、场馆设施、现场求助，以及每段演出的感官提示和触发时机。这些信息随草稿、只读链接和导出卡片保存。设计参考 [Guthrie Theater 的感官提示指南](https://www.guthrietheater.org/globalassets/5-plan-your-visit/accessibility/sensoryguide-guysanddolls.pdf) 和 [Barbican 的场馆 Visual Story](https://www.barbican.org.uk/sites/default/files/documents/2024-12/A%20Midsummer%20Night%27s%20Dream%20Visual%20Story%20Guide.pdf)。

1. 在样例页的「我在意」勾选「突发强声」和「闪光」。礼堂图会圈出推荐座位，19:10 乐队段会标出已知强声，19:00 主持开场会单列为闪光未确认；每段节目都可以标记想看、跳过或待定。返场栏只列 19:25 中场休息。
2. 点击「主办方编辑」，修改活动和节目。可以把未填完的表单保存为本地草稿；刷新后再次打开编辑页即可恢复。
3. 点击「预览观演卡」，按字段提示修正错误。预览页底部可生成只读链接，也可以使用文字版。
4. 在无痕窗口打开该链接，确认内容和生成时间。之后修改活动并生成新链接，旧链接仍然打开原内容。

## 技术栈与模块

- 礼堂交互参考 [Seatmap Canvas](https://github.com/alisaitteke/seatmap-canvas) 的座位分区和分级缩放；座位与声光计算使用本项目的 Vue、HTML 与 SVG 实现。
- 海报风格参考 [Neobrutalism Components](https://github.com/ekmas/neobrutalism-components)。配色使用 [Catppuccin Palette](https://github.com/catppuccin/palette)，操作图标使用 [Lucide](https://github.com/lucide-icons/lucide)，贴纸采用 [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji/tree/1ffb34c752ecf5d402f04cfb4b392c77f57c54bc) 的 3D 素材，授权见 [Fluent Emoji MIT License](public/licenses/fluentui-emoji.txt)。

前端用 **Vue 3.5、TypeScript 6、Vite 8、原生 CSS 和 HTML 表单**。运行时用 [Valibot](https://github.com/open-circle/valibot) 统一校验表单、草稿和分享内容；开发时用 [Vitest](https://github.com/vitest-dev/vitest) 测试，具体版本见 `package-lock.json`。应用没有后端，也未引入路由库、全局状态库或组件库。

| 位置 | 职责 |
| --- | --- |
| `src/App.vue` | 样例、编辑、预览、分享和错误页的切换 |
| `src/domain/event.ts` | 活动与节目模型、字段和时间校验、排序、三态与返场规则 |
| `src/domain/advice.ts` | 座位暴露明细、跳过节目标记与座位推荐排序 |
| `src/features/audience/` | 预览和只读页共用的「我在意」知情选择、时间线标注与观演计划 |
| `src/features/editor/` | 主办方表单、节目增改删、错误提示与焦点 |
| `src/features/share/` | 快照编码与还原、链接生成、文字版和复制 |
| `src/storage/`、`src/fixtures/` | 浏览器本地草稿和虚构晚会数据 |
| `src/style.css`、`tests/` | 页面样式与响应式布局；规则、草稿及快照测试 |

## 数据与分享规则

- 首版支持单日活动、1–24 段节目；每段结束时间须晚于开始时间。时间线按开始时间排序。声光与返场都区分有、无、未确认，只有明确可返场的段落才进入返场列表。
- 只有点击「保存本地草稿」才会写入当前浏览器的 `localStorage`。更换浏览器、端口或清除站点数据后，原草稿可能不可见。
- 链接把当时通过校验的活动内容和生成时间放进 `#card=v1.…`。快照使用 UTF-8 和 Base64 URL 编码，最长 **4096 字符**（含片段前缀）。链接中的内容可被持有者读取，请只填可分享的活动信息。
- 如果当前活动生成的链接超过上限，可复制当前活动的文字版。收到无效或超长链接时，没有原活动可还原，页面提供虚构样例及其文字版。
- `127.0.0.1` 是当前设备的本机地址。**本地开发时**生成的链接只能在这台电脑上打开；在公网地址生成的链接则可以跨设备打开。队友未启动项目时，也可以直接发文字版。

## 开发方式

需求梳理、建模、页面实现、测试、构建和 Qoder Sites 部署从 0 到 1 完整在 Qoder 中完成，v0.1.0 到公网版本的迭代记录见 [Qoder 开发记录](QODER-DEV.md) 和 [Qoder 使用过程记录](docs/evidence/qoder-usage-log.md)。

## 版本记录

| 版本 | 可用内容 |
| --- | --- |
| v0.1.0 | 虚构样例、观众时间线、声光筛选、安静区与返场 |
| v0.2.0 | 主办方表单、增改删、校验、本地草稿和观众预览 |
| v0.3.0 | 独立只读链接、快照生成时间、错误处理和文字版 |
| v0.4.0 | 「我在意」知情选择：座位推荐、逐段标注与想看/跳过/待定计划 |

四个版本都是在 Qoder 中完成并在本地验收的，接着用 Qoder Sites 发布上线。要继续迭代，从 [Qoder 开发记录](QODER-DEV.md) 开始。
