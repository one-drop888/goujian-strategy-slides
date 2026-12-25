# Declared narrative graph

The optional root `narrative` field adds a reviewable argument ledger to an existing deck spec. It is backward compatible: legacy decks without it still build and report narrative review NOT_RUN. `core/semantics/narrative.js` checks declared structure and evidence presence; it is not an autonomous storyline model.

Declare an `objective`; claims with IDs/text/kind/evidence_ids; evidence with source_id and actual slide/JSON Pointer bindings; one node per slide; forward edges with a named relation and explanation; optional decisions. Content nodes need a question and claim; later nodes need a transition. Roles: cover, transition, summary, detail, comparison, decision, appendix. Relations: introduces, supports, expands, contrasts, leads_to, recaps.

```json
{"objective":"确认收入差距及下一步验证",
 "claims":[{"id":"gap","text":"收入距目标40万元","kind":"FACT","evidence_ids":["sales"]}],
 "evidence":[{"id":"sales","source_id":"synthetic-sales","bindings":[{"slide":1,"pointer":"/rows/0"}]}],
 "nodes":[{"slide":1,"role":"detail","question":"实际与目标差多少？","claim_ids":["gap"],"evidence_ids":["sales"],"decision_ids":["review"]}],
 "edges":[],
 "decisions":[{"id":"review","question":"是否安排口径与原因验证？","claim_ids":["gap"]}]}
```

The example accompanies a table slide with a retained row of actual/target data. Bindings are restricted to supported content fields and fingerprint actual retained content plus unit/period. Required claims/evidence must be covered. An appendix disposition preserves evidence and stays traceable. If a Reasoning Plan is supplied, claim IDs/text/kind must agree with the plan and source IDs must be known. Source authenticity still needs a source ledger and review.

Exact repeated titles and repeated claim/evidence combinations produce redundancy candidates. A summary followed by detail may explicitly declare `expansion_note` to describe the added value. This is a reviewer assertion, not an algorithmic proof that similar wording is useful. Never delete a page or numerical evidence solely because words match. Unspecified owner/timing remains unknown; no dates, benefits or responsibility are invented.

The report distinguishes structural checks from `review_required: true`. `VISUALIZATION_OPPORTUNITY_REVIEW` requires the agent to judge whether a comparison/trend would communicate more clearly than plain numbers. The automatic checker does not simulate this judgment with keywords. Builds put the graph in the scene and page-level narrative context in editable speaker notes. Full semantic and aesthetic review remains a separate gate.

# 决策汇报与多轮修改

## 起稿前

先在私有工作记录写明听众、希望取得的决定、首要异议、可用时间、最新确认口径、禁用内容、版式和允许修改的范围。不得将姓名、私人偏好或未脱敏材料写入公共示例。用户本轮明确要求优先于偏好。新数据与已确认口径冲突时先分清适用时间和范围，仍有冲突就标出待核实项。

| 听众 | 首屏内容 | 放入附件 |
| --- | --- | --- |
| 高管 | 建议、影响金额或目标、需要拍板的事项 | 原始测算与备选参数 |
| 分管负责人 | 核心差距、选项利弊、资源需求 | 分区域测算 |
| 部门负责人 | 差距、行动、依赖和已确认的分工 | 过程记录 |
| 财务审批 | 上期实际、本期申请、增减来源和预算边界 | 明细、公式、敏感性 |
| 一线 | 谁适用、怎么办、例外如何处理 | 规则出处 |
| 专业研究 | 发现、样本、方法和适用边界 | 原始证据与稳健性检查 |

先列来源、日期、单位、分母、地域、实际或预测、版本和冲突。保留用户纠正的指标定义。分别记录事实、计算、解释、假设与建议。缺少依据时降低结论强度。用既有 Reasoning Plan 验算同比、比率和差额，复用 metrics 绑定标题和图表。

## 先合并论证，再分配页面

1. 写一句会后需要作出的决定。纯分析可写研究问题，一线材料写执行条件。封面之后的首个实质页直接给出结论、关键依据和诉求。
2. 为每页写一个问题和一项新增信息。同一个问题即使换标题、换图形或隔了几页也要一起评估。删掉该页会失去什么？没有损失就合并。先迁移证据和例外，更新引用及页码，再删重复表达。审查附件是否保留了决策所需的反例。
3. 汇总与明细分工明确时可并存。记录 expansion_note 说明明细解决的追问。相同数据支撑不同决定时保留不同结论并记录原因。避免默认目录、纯过渡和复述式结尾。对用户指定页数按实际总页数核对，不能靠改标附件规避。
4. 先用原稿或品牌规范，其次按听众和内容选色。经营数字默认浅底，高对比强调差异。保持跨页同指标同色，正负变化补符号。标题先测宽，能单行就不折行，过长先压缩措辞，保留周期、单位、限定词。禁止靠缩字强塞。比较用同尺度图表，费用变动可用原生表格逐项列出起点、增减和终点。
5. 预演最可能的质疑，逐条定位到证据。30 秒看懂诉求，3 分钟看完主要依据，10 分钟可查测算。只有实际计时试读才记录达标。单页复核标题、重点数字、完整论证，分别以 3、10、30 秒为试读目标。

## 十种业务复核场景

| 场景 | 检查要点 |
| --- | --- |
| 目标分配 | 目的与约束、候选方案、统一城市样本、同期实际验证、推荐及风险。权重需有来源 |
| 预算申请 | 将相同市场压力导致的政策变化合并说明，再对照上期实际和本期申请，验算增减来源 |
| 政策门槛 | 给出阈值上下的具体组合和影响，缺少测算时标为拟议 |
| 客群整合 | 逐个边界案例验证是否重叠或遗漏，列出执行动作 |
| 权益调整 | 只对照原政策和新政策，核查金额、资格和执行负担 |
| 竞品变化 | 时间对齐促销与销量，区分相关性和因果 |
| 区域预测 | 区分自报、上限和预测，核对差异基准及各层合计 |
| 专项审批 | 范围、例外、单项上限、总额和待批事项放在一起 |
| 成果总结 | 每个成果给出基准和变化，去除无结果的重复过程 |
| 局部修改 | 保留原稿，先列受影响的总计、比例、标题、结论和图表，再逐项检查差异 |

## 运行只读复核

使用带 [narrative](narrative-graph.md) 的原始 spec。将下例另存为私有 brief.json，按实际稿件修改。页号从 1 开始，JSON Pointer 下标从 0 开始。ask_pointer 相对首个实质页，其余路径相对整份 spec。

```json
{
  "audience": "经营决策层",
  "mode": "decision",
  "decision_id": "d",
  "ask": "请确认预算调整",
  "ask_pointer": "/title",
  "max_body": 2,
  "pages": [
    {"slide":1,"topic":"预算","adds":"调整金额"},
    {"slide":2,"topic":"预算","adds":"样本依据"}
  ],
  "constraints": [{"label":"比较基准","pointer":"/slides/0/headers/1","expected":"上期"}],
  "comparisons": [["/slides/0/headers","/slides/1/headers"]]
}
```

运行 `node core/semantics/narrative.js spec.json brief.json`。analysis 和 execution 模式无需 decision_id、ask 和 ask_pointer。每页均按序声明 topic 和 adds，包括封面和附件。max_body 只计算实质正文。comparisons 绑定要求完全相同的列头或样本。需要加总时增加以下键，先核对原始值确实同单位、同周期且可加。

```json
{"totals":[{"unit":"台","period":"本期","parts":["/slides/1/rows/0/2","/slides/1/rows/1/2"],"total":"/slides/0/rows/0/2"}]}
```

局部修改前冻结已确认的原稿和约束，按用户授权列出叶子值，如 `"edit":{"allow":["/slides/1/rows/0/2","/slides/0/rows/0/2"]}`。追加第三个参数 previous.json。检查 changes 中每项是否符合意图。不得根据事后差异自动扩大允许范围。增删页和重排走重构流程。直接编辑外部 PPTX 遵循现有受限编辑流程。

| 退出码 | 处理 |
| --- | --- |
| 2 | 修复输入、证据、口径或越界修改后重跑 |
| 1 | 按页对复核，合并或记录保留的具体理由。出现候选不会自动删页 |
| 0 | 已声明的检查完成，继续人工语义审查与构建、渲染、投屏复核 |

程序只检查已绑定内容。它无法自行确认来源真实性、语义等价、单位声明、领导偏好、未绑定的关联变化或最终可读性。独立审阅时先读成稿再对照原始要求，记录遗漏、反例和仍需确认的信息。仅按需生成摘要、讲稿、问答和测算明细，复用同一组数字。交付前移除内部复核记录。

## 复核通过后生成 PPTX

从安装目录运行以下命令。只做检查时省略 --out。局部修订时把上一版原始 spec 放在 brief 和 --out 之间。

```bash
node core/semantics/narrative.js spec.json brief.json --out out/review.pptx
```

先建好输出目录，给每轮选用新文件名。退出码 1 或 2 时不要交付旧文件。退出码 0 之后仍需执行渲染、数据和视觉复核。brief 不进入 PPTX 和场景文件，命令行复核结果可能包含听众等内部信息，请按私有资料保存。

### 来源冲突和保留理由

以下是可并入 brief 的独立字段。总页数上限 max_pages 包括封面、过渡页和附件。只有程序标出相应页对且审阅者确认两页各有用途后才填写 keep。更改内容后重新判断保留理由。每条 sources 对应一个指标在相同单位、时间和范围内的多个来源。先把口径不一致的资料分开。值不同时必须有选定来源和选择依据，所选值必须与稿件中绑定的值完全相同。

```json
{
  "max_pages": 3,
  "keep": [{"slides":[1,2],"reason":"第1页给出申请上限，第2页展示可复核的单项测算"}],
  "sources": [{
    "pointer":"/slides/0/rows/0/2","metric":"实际交付","period":"上半年","unit":"台",
    "observations":[{"id":"初稿","value":88},{"id":"复核表","value":90}],
    "selected":"复核表","reason":"已按同一截止日去除重复记录"
  }]
}
```

### 备选方案复核

仅在需要比较方案时填写 options。baseline 和 sample 绑定每页实际表头及按顺序排列的样本标签。数字指针下标从 0 开始。slide 从 1 开始。每个方案必须关联该页有证据的论点。模型负责审查理由是否成立，程序负责检查引用和一致性。以下片段用于有两页图表且各自声明了 labels、period 和论点的稿件。

```json
{
  "options": {
    "baseline":"上年同期","sample":["甲市","乙市"],
    "recommended":"A","rationale":"两市渠道稳定，优先控制分配波动",
    "alternatives":[
      {"id":"A","slide":1,"claim_id":"a","basis":"同期交付","benefit":"便于承接","risk":"低估新增容量","labels":"/slides/0/labels","benchmark":"/slides/0/period"},
      {"id":"B","slide":2,"claim_id":"b","basis":"可服务市场容量","benefit":"反映增长潜力","risk":"依赖新增渠道","labels":"/slides/1/labels","benchmark":"/slides/1/period"}
    ]
  }
}
```
