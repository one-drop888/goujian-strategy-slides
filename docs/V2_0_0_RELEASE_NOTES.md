# Goujian Strategy Slides 2.0.0

## 决策汇报

先明确听众、需决定的事项和主要理由。合并重复论证，保留形成判断所需的证据、例外和备查明细。局部修订时核对允许变化的字段和关联总数。

使用带 narrative 的原始稿件与单独保存的 brief。详见 [决策复核说明](../skill/references/narrative-graph.md)。

```bash
node core/semantics/narrative.js spec.json brief.json --out out/review.pptx
```

复核会检查首个实质页的请求、页数、跨页重复候选、来源冲突、样本及比较基准、合计和指定修改范围。需要人工判断的重复页须先处理。原有普通稿件构建入口继续可用。

## Scope and verification

The optional reviewed build uses the same native PPTX renderer. Keep the brief and terminal output private. Verify factual accuracy, readability and audience fit independently. The comparison suite retains historical contracts and checks the installed candidate against the published 1.3.2 Runtime ZIP. A version string in source does not prove publication or enterprise approval. Use the release page to identify published artifacts.
