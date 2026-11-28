# 开场前｜Qoder 继续开发

本次的 v0.1.0、v0.2.0、v0.3.0 全部在 Qoder 中完成开发并在本地验收。在 Qoder 打开当前「开场前」目录即可继续开发。早期版本在 archive/开场前-三版源码.zip 中，解压后可分别查看。选的目录应当直接包含 `package.json`。前两版供比较，不需要把文件合并到 v0.3.0。

打开后，在该目录使用 Node.js 24，先按 [README](README.md) 运行 `npm ci` 和 `npm run dev`，点击「主办方编辑」确认基线可以运行。开始改动前，可先跑 `npm run test` 和 `npm run build`。

## 接手时先看这些文件

- 改字段或三态规则：`src/domain/event.ts`；同时检查编辑页、样例、草稿和快照是否还匹配。
- 改观众页：`src/features/audience/AudienceView.vue`；预览和只读页共用它。已确认的刺激和未确认信息均保留文字说明。
- 改主办方表单：`src/features/editor/EventEditor.vue`；允许先保存不完整草稿，进入预览时再要求必填字段完整。
- 改链接或文字版：`src/features/share/`；若修改快照结构，先考虑如何继续读取已有的 `v1` 链接。保留长度检查和文字版。

## 本地验收记录（2026-11-28）

| 项目 | 验证结果 |
| --- | --- |
| 样例与强声 | 勾选「突发强声」后，19:10 乐队演出被标出；19:25 中场休息是唯一确认可返场的时段。 |
| 闪光与未知状态 | 勾选「闪光」后，19:00 主持开场在「需要再确认」单列；未确认的返场没有进入返场列表。 |
| 编辑与链接 | Chrome 实测了时间错误及焦点、节目增改删、草稿保存和刷新恢复；新开无持久配置的独立会话，无原草稿也能分别还原旧、新活动和快照时间。 |
| 窄屏与键盘 | Chrome 中检查了 390px 观众页、320px 编辑和只读页无横向滚动；用 Tab、Enter 和空格完成跳转及筛选，标记同时有文字。 |
| 失败路径 | 无效、未知版本、超长链接分别提示并可打开样例；生成超长链接时可使用当前活动文字版，接收无效链接时只提供样例文字版。 |
| 本地启动与构建 | Node.js 24 下验证 `npm ci`、`npm run dev`、11 项 Vitest 测试以及 `npm run build`。 |

本轮浏览器检查使用桌面 Chrome 调整窗口尺寸。真实手机、Safari 和读屏软件还没有验收。可先复核真实演出场景中的用词、返场变化和安静区指引，再选下一项开发。

## 库的取舍

[Valibot](https://github.com/open-circle/valibot)（MIT）已用于校验，[Vitest](https://github.com/vitest-dev/vitest)（MIT）已用于自动测试。[fflate](https://github.com/101arrowz/fflate)（MIT）可等真实活动数据经常超长时再评估，用于压缩链接；引入前要考虑旧链接兼容和解压后的体积上限。[axe-core](https://github.com/dequelabs/axe-core)（MPL-2.0）可用来补充无障碍扫描，需结合键盘和读屏检查。这两项候选目前没有加入依赖。
