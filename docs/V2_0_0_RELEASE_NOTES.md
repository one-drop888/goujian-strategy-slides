# Goujian Strategy Slides 2.0.0

## 决策汇报

先明确听众、需决定的事项和主要理由。合并重复论证，保留形成判断所需的证据、例外和备查明细。局部修订时核对允许变化的字段和关联总数。

使用带 narrative 的原始稿件与单独保存的 brief。详见 [决策复核说明](../skill/references/narrative-graph.md)。

```bash
node core/semantics/narrative.js spec.json brief.json --out out/review.pptx
```

复核会检查首个实质页的请求、页数、跨页重复候选、来源冲突、样本及比较基准、合计和指定修改范围。需要人工判断的重复页须先处理。原有普通稿件构建入口继续可用。

## 安全依赖与安装

图片处理及完整渲染使用固定官方修复源码的 Pillow 13.1.0.dev0，校验源码 SHA256、安装来源、构建依赖和原生功能。实时公告查询包括包版本和源码提交；发生告警或查询失败仍阻断发布。Python 3.9/3.10 继续支持无 Pillow 的核心层。请使用[安装说明](INSTALLATION.md)中的 Bootstrap 和系统构建前置条件。

## Scope and verification

The optional reviewed build uses the same native PPTX renderer. Keep the brief and terminal output private. Verify factual accuracy, readability and audience fit independently. The comparison suite retains historical contracts and checks the installed candidate against the published 1.3.2 Runtime ZIP. A version string in source does not prove publication or enterprise approval. Use the release page to identify published artifacts.

## 试跑两市目标分配

源码仓库提供一份[三页模拟稿](examples/decision/allocation.json)和[复核要求](examples/decision/brief.json)。在源码根目录完成依赖安装后执行以下命令。实际使用时请将私有资料保存在仓库之外。

```bash
mkdir -p out
node core/semantics/narrative.js docs/examples/decision/allocation.json docs/examples/decision/brief.json --out out/allocation.pptx
```

首页建议两市按同期交付占比分配 110 台，后两页分别核对按交付占比和市场容量分配的结果。两种分法下，乙市分别需要增加 4 台和 15 台。表头顺序、同期实绩、总量及各市增量均绑定到实际单元格。将第三页的甲市与乙市表头互换，复核应返回 2。请用新输出路径试验，以免把旧文件误认为本次生成结果。交付能力和推荐理由仍需业务人员判断。

示例将已核对的三页标题、市场容量和关键合计写入独立约束。可将第二页标题中的 10% 改为 20% 验证拦截。该检查只对比确认过的值，不能自动理解任意标题中的增幅。更新基准时，先按原始数据重算，再由复核人确认新约束。请勿从待核对的稿件自动覆盖约束。
