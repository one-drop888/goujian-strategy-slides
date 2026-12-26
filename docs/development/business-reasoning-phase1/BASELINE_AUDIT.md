# 冻结基线复用审计

日期：2026-12-27（中国时间）。基线标签对象 f8dc1ab67ee2940b6083ae613e7a78db5f888a48，解引用 commit 9f8756ec529570987f6b2fc81b9ad938795e0526；读取时 main 同 SHA。正式 Release #498638513 / v2.1.0，发布时间 2026-12-27 00:50:51 CST；该 SHA push CI 51971635177、Security 51971635144 均 success，dispatch Release 51971734922、51974854871 均 success。以上是连接器查得的历史运行状态，不是此次重新执行测试或安全审查。

## 静态审计结论

| 模块（精确基线） | 已实现/观察 | 复用策略及缺口 |
|---|---|---|
| core/reasoning/calculations.js | evaluateCalculation: sum/difference/ratio/percent_change；有限数、单位/指标/时间窗、分母、重复输入、严格误差；百分数差用 pp | 候选共享纯函数；不能直接用于异指标乘积、成本×量、加权目标或任意数学表达；新操作需显式类型定义及独立测试，禁止放宽旧约束。 |
| core/reasoning/validate-plan.js + core/schema/reasoning-plan.schema.json | Agent 编写计划；核对来源/论点/依赖 DAG、JSON Pointer 数字原文、哈希、证据覆盖及 PPT 绑定；非 JSON 原始材料要复审 | 分离通用来源/论证验证有价值，但当前 plan 强制 deck/slides/content_decisions；不能把它当独立商业推理协议。sourceVerification 会读 planDir 相对文件；新入口必须先限定授权根、拒绝遍历和符号链接，不直接信任输入 path。哈希只能证明字节一致，不证明事实真实。 |
| core/reasoning/compile.js | 编译计划到可编辑 PPTX、spec、sidecar，依赖 renderer | 留在 Slides；候选适配器只转换已批准的分析记录，禁止把私有 brief/完整输入带入演示。 |
| core/semantics/numeric.js + core/schema/metric.schema.json | typed metric、storage_scale、原始值、单位、时间窗、denominator、missing_policy、绑定、百分数/百分点、显示格式 | 优先复用明确数值规则，显示绑定仍属 Slides；先做薄适配/契约测试；不能把显示格式当商业数据口径。 |
| core/analytics/index.js + registry + analytics schema | 3 recipes：business-performance、sales-conversion、project-analytics；校验实际/趋势/分项、成熟队列/去重、累计人天与成本，保留 null；函数返回 {spec,audit} | Analytics 候选先复用 audit 输出；不直接拆文件；目前依赖 Ajv、数值模块与 deck生成，不是通用求解器；新模型以合成数据扩展。 |
| core/schema/evidence.schema.json | 简单 evidence kind/value/unit/period/source/note | 不等于通用证据登记；需新协议加入来源身份、授权范围、冲突、核验强度和未知。 |
| core/semantics/narrative.js | inspectNarrative 及 review：图结构、指针、首屏决定、重复候选、限制、合计、对照、局部变更 | Slides 下游复用；不能自主判因果、语义等价或是否应删除论点。 |
| core/qa/semantic.js + data_fidelity.py + skill/scripts/quality_gate.py | 检查 PPTX原生对象数值/单位/图表/结构，回读分析数值、几何、字体、空间；视觉记录与 PPTX hash 对应 | 保留；业务正确性验证须独立于 PPT，通过单元、反事实、盲审，视觉 PASS 不能证明事实或结论。 |
| core/planner/visualization.js | 规则推荐页型和复核布局/来源/单位；不读图像像素，不生成图像 | 继续属于 Slides；非商业推断器。 |
| core/safety/paths.js | canonicalPath/sameFile/assertNotInput/assertDistinctOutputs 保护输出 | 复用思路，新增根目录白名单、输入上限、默认只读；不能把输出保护等同读权限控制。 |
| distribution/runtime-manifest.json + scripts/package_runtime.py | 固定文件白名单、映射 package.json、确定性 ZIP，源码明确包含 docs，根目录只能有一个 SKILL.md | Phase 1 只在 docs/development 放候选；源码包将含这些资料并被扫描；Runtime 未纳入。不新增 SKILL.md 或私改分发器。将来独立 Skill 需独立项目/受审分发契约。 |
| security/security-gate.json + scan_skill_package.py + workflows | 固定 scanner 2.3.1、100 包 hash lock、高/严重阻断、精确 ledger、PDF 窄域复核、Git blob 归档身份、receipt 全量强制；Python/Bash 分析，JS行为/语义 NOT_RUN | 不改锁、ledger、扫描、PDF policy 或 CI。新独立项目必须继承同等强度的完整门禁，不能引用旧 PASS。 |
| scripts/capability_parity.py + runtime_acceptance.py | 历史能力对等、矩阵、回读、示例、基准、实际安装；Release 绑定一整套验收 | 后续抽取前建立 V2.1 与候选双向兼容测试，旧套件全部保留；未来独立运行时必须有自身验收契约。 |

## 主要风险
1. 现有计划的表达约束高度耦合 PPT；独立业务输出不应要求 slides。
2. 运算操作只覆盖四个操作，不应冒称支持复杂预测、优化或因果估计。
3. 规则路由、模型选择、反方挑战、事实真实性需要 Agent/人工；同上下文自检不算独立评审。
4. 新文档会进入源码归档（即使未进入运行时），因此须跑新提交的安全门和 CI；不得自批新增发现。公司平台/跨平台/视觉等仍需单独验证。
5. 不迁移现有功能或增依赖，先以记录协议和显式 adapter boundary 证明复用；避免提前建立新平台。
## 可核查文件 Git blob SHA（非 SHA256）
- `core/reasoning/calculations.js`: `01623026597ecba2bd25a0662ebd40ec1c40f02e`
- `core/reasoning/validate-plan.js`: `91a65f76cf269dd93ad62f7e45d0b3851a2f8246`
- `core/reasoning/compile.js`: `36b51ab6e4ddc3bf63e7b99b5f736e5adcbd33bc`
- `core/semantics/numeric.js`: `05cf5d561770a1d422f1155a77d30aee6056ed23`
- `core/semantics/narrative.js`: `8d6c0bac22fc719e0726747ce23cf41080286c81`
- `core/analytics/index.js`: `09948f67a112731f4d1b1d3e3a0d39e36c082549`
- `core/schema/evidence.schema.json`: `57543136129c5c1bb6b1613bb7db8927bae3a1b7`
- `core/schema/metric.schema.json`: `53894a1b2112c767ce05371805ae5b9abc5c3e09`
- `core/qa/semantic.js`: `d027f2fcbb21e05f9f640ffbd7cac5a301204e3f`
- `core/qa/data_fidelity.py`: `028cbcf25d5743e550ee6059b890b8a479c6c515`
- `core/safety/paths.js`: `e15531465fb35ba10c1af7c5b443f78a86a62aee`
- `skill/analytics/registry.json`: `05bddfb4ca7305c59cc43c28d87e5ecf68d7baf4`
- `skill/references/reasoning-plan.md`: `61b3b035622284d3df9610291aa784eda9987ef8`
- `skill/references/narrative-graph.md`: `2b173071e6c5145b88814e1790fea3207c80b9a1`
- `distribution/runtime-manifest.json`: `45fcdf85341e688b02a0ff548c70d24c9ac25213`
- `security/security-gate.json`: `9ee36430c57a57fb68467a6377bb02a801d1d842`
- `scripts/scan_skill_package.py`: `37c806bda3654619095941aa5fba315294bf411e`
- `scripts/package_runtime.py`: `52bb64c7ba8bb8822c9531a688a4beb26c9f3094`
- `.github/workflows/ci.yml`: `6cdba571677e8e8fa43247c409bf1f1685f1cf9b`
- `.github/workflows/release.yml`: `b856f6e75210747d454516eb04230ea3c262cf0a`
- `.github/workflows/skill-security.yml`: `8ae38c1077ec8b420fca8a3f72fd680789a79ce9`
- `package.json`: `d48971aabf3e9fa6bb1a55fa3da8a95c28110a6d`
- `core/planner/visualization.js`: `b5b127d6cada7887063e792105bf60e41c3df17a`
- `core/schema/reasoning-plan.schema.json`: `9c7363927f0a1881bff45d335b98768fdb3ad35d`
- `scripts/capability_parity.py`: `a9d473816964e58abadd266293c8c20f8a796685`
- `scripts/runtime_acceptance.py`: `38d5c29915b5e480fe9a4d1bfea2fac417144848`
- `skill/scripts/quality_gate.py`: `2ed127864b303fec270fda88cf8a3ac9ae1b773c`
