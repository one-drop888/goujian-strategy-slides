# Goujian Business Reasoning — Phase 1 (design candidate)

状态：DESIGN_CANDIDATE；不是可安装 Skill，不是 V3.0 发布。冻结基线 v2.1.0，commit `9f8756ec529570987f6b2fc81b9ad938795e0526`。本目录仅供开发审阅，不加入 Runtime 清单。全部案例为虚构通用企业情景，所有数字为合成数据。

目标：证明在同一模型及可比预算下，结构化商业推理能否比通用模型及 V2.1 提升实际决策质量，且不会制造证据或过度增加成本。

## 审阅入口

- [基线复用审计](BASELINE_AUDIT.md)：现有、复用候选、缺口与风险。
- [架构及迁移路线](ARCHITECTURE.md)：独立技能、共享内核、接口、阶段门禁。
- [协议](PROTOCOL.md)、[候选 JSON Schema](decision-record.schema.json)、[合成交换示例](example.decision.json)。
- [方法论与来源提炼](METHODOLOGY.md)：真实商业讨论、个人方法、实践与矛盾分析、成熟商业框架；隐私及验证边界。
- [12 个推理模型规范](MODELS.md)：每个的输入、输出、规则、反例、验收。
- [30 个问题输入](cases.json) 与 [评分键](rubrics.json)：分离输入和评分，仅由评审读取评分键。
- [对照实验计划](EVALUATION.md)：分层抽样、首轮27次生成上限、盲评、指标及停止条件。
- [本轮校验记录](VALIDATION.md)：实际执行及限制。
- [轻量校验](validate_fixtures.py)：检查设计素材与协议示例，不是商业推理运行器或正式发布门禁。

## 状态
- 已完成：基线静态代码审计、候选设计、合成评测材料、结构检查脚本。
- 未建设：独立 Skill 入口、路由执行器、通用计算扩展、跨技能适配器、独立安装包；现有 Slide Skill 无变更。
- 未验证：个人方法的真实对话原文及结果审计、模型对照实验、真实业务收益、独立语义/安全评审、跨平台及企业平台准入。不可将已有 V2.1 Release PASS 继承到新候选提交。不得修改审核账本自批、不得跳过永久门禁，不进行发布。
