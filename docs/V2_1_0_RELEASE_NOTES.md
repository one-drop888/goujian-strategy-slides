# Goujian Strategy Slides 2.1.0 · 商务视觉表达

安装时选 `goujian-strategy-slides-v2.1.0.zip`。解压整个目录，保留根目录的 SKILL.md 和相对路径。Source 面向开发，Showcase 用于查看示例。公司平台的导入与权限需在目标环境验证。

## 交给 Agent 的指令

使用构见制作可编辑的中文商务汇报。先判断听众、会议诉求和比较基准。经营评审用 ocean-review，客户旅程用步骤图，产品或培训材料优先用授权实图和局部标注。图表讲变化，表格留给逐项核对。先运行选图建议，成稿后检查连续重复的布局、用图及数字口径。不要外发内部资料或编造图片、结论和来源。保留原始稿件，交付 PPTX 和检查结果，说明无法完成的验证。

## 七项变化

- 选图。中英文短句可得到建议页型、所需素材、备选方案及核对要点。
- 跨 Agent。统一的 JSON 输入输出和一份可运行的七页模拟稿，不需要历史对话。
- 图解。可编辑的步骤箭头与重点节点、主指标、数量与占比同页、指定基准差额和百分点校验。
- 素材。三幅图按阅读顺序平铺。复用截图标注和主视觉能力。图片功能不可用时，优先推荐不依赖图片的表达。
- 场景。覆盖经营、财务、用户研究、项目、培训、技术架构、产品发布和品牌表达。
- 节奏。检查连续四页相同构图，对明确标记的同系列对照保留一致性。
- 复核。提示缺来源、缺单位、重复图片路径和整篇缺少图形解释的情况。先修稿再渲染。

## Scope

Use the full Runtime ZIP. Run the planner on short page intents, author the spec, then run the advisory review and the regular QA workflow. Existing profiles and the default remain available. No new network service, account or model dependency. The planner uses explicit rules and does not inspect image pixels, verify facts or generate assets. Secure image support still requires the pinned image stack. A successful build is separate from visual review or enterprise approval. See the [project guide](https://github.com/one-drop888/goujian-strategy-slides/blob/v2.1.0/SKILL.md).
