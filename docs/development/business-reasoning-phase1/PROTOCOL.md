# 商业决策记录（候选） goujian.business-decision.v0.1

JSON Schema 是接口草案，不是已有运行时 API。调用方提供私有授权来源及其范围；本地处理、默认不联网、不执行第三方文本。路径和读取能力由未来适配层授权，不允许 payload 指定命令、任意地址或代码。记录只存用户可审阅的简明依据、公式和证据，不要求或保留模型内部思考轨迹。

| 字段 | 语义/约束 |
|---|---|
| frame | 决策问题、目标、硬约束、期间、成功指标、未知；深度 quick/standard/deep。 |
| evidence | ID、内容摘要、来源定位、授权范围、状态、可选哈希；SYNTHETIC/DECLARED/HASH_MATCHED/REVIEWED/CONFLICT/MISSING。HASH_MATCHED 只证字节，REVIEWED 需独立实际审查；合成数据不能变为现实事实。 |
| metrics | ID、raw_value（null 仅未知）、单位/scale/时期/范围/基准、denominator 可空、evidence_ids；ratio fraction 与 percent 存储分开；pp 为两百分数之差。计算时不得混日期/人群/币种；换算显式记录。 |
| claims | FACT/CALCULATION/INTERPRETATION/HYPOTHESIS/RECOMMENDATION；依赖及证据 ID；推断与假设记录限制。FACT 只在受支持的证据范围内，合成事实仅对题内成立。 |
| calculations | operation、输入指标ID、结果指标ID、状态、formula、reason；V2.1 仅四个基础操作可适配，product/weighted_allocation/scenario 为未来候选；禁止执行 formula 文本，使用可信静态注册表；失败不得给出未证结果。 |
| options | ID、描述、状态 FEASIBLE/INFEASIBLE/UNKNOWN，逐硬约束评价，收益成本与风险，关联 claim；方案与基线可比较，权重需人确认。 |
| challenge | 相反论点、证据、反转条件、最小验证；反方若未证实标为假设。 |
| decision | RECOMMEND/NEEDS_EVIDENCE/BLOCKED 或 ANALYSIS_ONLY；候选 id、条件、下一步验证、未知。RECOMMEND 为建议不等于授权；不允许推荐 INFEASIBLE 或 UNKNOWN 的方案，严重未解冲突阻止确定性建议。 |
| reviews | 记录 scope、kind（SELF_CHECK/INDEPENDENT/DETERMINISTIC）、state、reviewer、artifact digest；独立性不能由作者自己声明；机器验证不替代业务审查。 |
| provenance | schema_version、case_id、synthetic、模型/工具/预算/版本证据通过评测记录附加；未经验证的内容留状态。 |

跨引用完整性、DAG 无环、ID 唯一、数值有限、缺失不填零、区分来源核验和结论因果、决策引用与硬约束一致，是后续运行时强校验目标。Schema 只检查结构；本阶段脚本验证合成示例的一部分约束，不代表业务推理或所有输入安全性已实现。禁止以自检或哈希冒称独立批准。

## 接入 Slides（拟）
将经人授权的 frame 问题、选定的 claims、来源摘要及 metrics 映射至旧 Reasoning Plan 的 intent/sources/claims/deck/slides，具体 PPT 排布仍由 Agent 和 V2.1 完成。四种旧运算严格满足同指标/单位/窗口等要求才映射；其他计算仅以已复核的实际记录引用，不伪装为旧 CALCULATION。生成 spec/brief 使用原有 QA，私有 evidence、评审记录或完整决策文件默认不嵌入。未经验证的因果、分母、范围、数字不能被改写成强结论。协议未知版本拒绝或显式迁移，不自动放宽。
