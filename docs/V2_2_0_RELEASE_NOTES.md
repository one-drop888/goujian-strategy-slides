# Goujian V2.2 — Visual Intelligence｜汇报语境与视觉表达智能

支持语境规划、证据分层、事实与归属复核、私有修订约束和可选研究交接。原生图表与表格可同指标、步骤、反馈路径、能力层级组合。保留原 CLI、主题、旧意图输入和未指定 compound 的面板布局。

参阅 [设计、输入与复现说明](https://github.com/one-drop888/goujian-strategy-slides/blob/v2.2.0/docs/V2.2.md) 和 [两页合成述职样例](https://github.com/one-drop888/goujian-strategy-slides/blob/v2.2.0/skill/examples/annual-compound.json)。

## 2026-12-27 本地验证

- 仓库 npm test 退出 0，17 个样例契约通过。环境条件导致部分测试跳过。补充执行 test_editorial.js 共 12 项通过，覆盖无依据降级、容量、局部授权、锁定与表述审阅。
- 采用 annual-compound.json 一例。LibreOffice 导出 2 页 PDF 并逐页检查 PNG，未见遮挡、截断或过度压缩。第一页柱图 90、110、130、150 合计 480 件，96 件抽检已含在总量内。第二页四个计划阶段对应分工，保留未批准条件。
- Codex 逐页复核了重建的原生 PPTX，SHA256 为 `f1f1d804ae8dbb6e12fd6e0ac7d5773fc482cf79881534794408369ff69d70b5`。Quality Gate 返回 PASS_WITH_NOTES，视觉复核记录绑定到这份样例。跨页过渡未单列 edge，状态和职责已按合成材料复核。局部复核使用合成内存差异，不保存私有需求。
- npm 官方源与 OSV 检查 128 个坐标，零发现。扫描器拒绝惰性负例及 PDF 负例。具体 ZIP 的安全结果以对应提交的扫描回执为准，不继承旧版批准。

- [独立安全审查](https://github.com/one-drop888/goujian-strategy-slides/blob/v2.2.0/docs/development/V22_LEDGER_REVIEW.md)逐项核实 38 条扫描记录。发布包的预检、扫描和回执验证结果见随版本提供的证据文件。
