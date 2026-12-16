# Genius Index 0.3 · 公开评分协议

评估点子，避免用结果推断人的智力。先写清目标、具体机制、最可能失败之处，再做查新。返回一个 JSON 对象，可粘到「带证据查新」或作为 genius_score 的 doc。下列模板为未完成状态。

```json
{
  "title":"一句话点子","pitch":"场景和机制",
  "scores":{"N":5,"U":5,"S":5,"F":5,"D":5,"T":5,"G":5},
  "evidence":{"N":"","U":"","S":"","F":"","D":"","T":"","G":""},
  "prior_art":[],
  "search":{"queries":[],"counter_search":false,"blind_spots":[]},
  "weakness":"","next":"","dispute":false
}
```

每维 0–10，5 为中性。N 新颖度、U 有用性、S 非显然性、F 成立度、D 延展性、T 意外性、G 具体性。evidence 同名逐项解释。可用 N1 机制、N2 组合、N3 场景的最大值替代 N，组合需另填 combo_rationale，解释这些部分如何一起解决问题。缺少解释时不计 N2。evidence.N 说明各层先例及差异。找不到依据的评分项请删除。

每个 prior_art 条目包含 title、url、kind、note（共同点与区别）、similarity（0–1）。至少三条不同路径的 HTTP(S) 链接、两个主机名、两组来源。分组为 product / failed，paper / patent，proposal / community。另需三条不同检索词、实际反向查找后设 counter_search 为 true、填写 weakness，列出 blind_spots 及下一步 next。无法联网就明确记录盲区，不虚构来源。争议标 dispute。

总分为七维加权均值乘 100，N 占 45%，其他六项均分 55%。完全没有线索或评分依据时返回 gi=null，暂不评分。初评或资料缺失上限 550。材料齐备上限取 899 和 350 + 65 × N 的较小值。最高相似度达到 0.8 时 N 至多 5。规则仅检查材料结构，无法验证链接内容或独立性。未开放 900 分档。新版材料齐备且达到 600 分的本机记录可列为候补，同题按最高分展示。候补未经独立核验。