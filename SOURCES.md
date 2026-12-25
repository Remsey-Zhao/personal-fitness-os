# Personal Fitness OS · 科学参考资料与来源

编制日期：2026-12-25  
原则：**能核对的标出来源；不能核对的写清边界；不编造文献、URL、图片授权或具体视频。**

## 1. 科学参考文献（16 条，页面课程/计算器/安全模块引用）

> 核验方式：通过 **PubMed E-utilities API** 与 **Crossref API** 按 PMID/DOI 查询题名、期刊并确认对应；`tests/link-check.json` 记录的是本机直接访问网页的状态（部分出版社/机构站点对自动请求返回 403，不代表链接失效）。

| 编号 / 用途 | 文献 | 链接 | 核验 |
|---|---|---|---|
| 解剖与生理基础 | OpenStax, *Anatomy and Physiology 2e*（开放教材，CC BY 4.0） | https://openstax.org/books/anatomy-and-physiology-2e/pages/1-introduction | 直接访问 200；CC BY 4.0 |
| BMI 分类 | WHO, *Obesity and overweight* fact sheet | https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight | 直接访问 200 |
| 蛋白质摄入共识 | Jäger et al. 2017, *ISSN Position Stand: Protein and exercise*, JISSN | https://doi.org/10.1186/s12970-017-0177-8 | Crossref 题名匹配；DOI 直连 403（出版社反爬） |
| 低负荷 vs 高负荷 | Schoenfeld et al. 2017, *Strength and Hypertrophy Adaptations Between Low- vs. High-Load Resistance Training*, J Strength Cond Res | https://pubmed.ncbi.nlm.nih.gov/28834797/ | PubMed E-utilities 题名匹配；直连 203 |
| 训练频率 | Schoenfeld et al. 2016, *Effects of Resistance Training Frequency on Measures of Muscle Hypertrophy*, Sports Med | https://pubmed.ncbi.nlm.nih.gov/27102172/ | PubMed E-utilities 题名匹配；直连 203 |
| 基础代谢公式 | Mifflin et al. 1990, *A new predictive equation for resting energy expenditure in healthy individuals*, Am J Clin Nutr | https://pubmed.ncbi.nlm.nih.gov/2305711/ | PubMed E-utilities 题名匹配；直连 203 |
| 蛋白质补充 meta 分析 | Morton et al. 2018, *A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains…*, Br J Sports Med | https://doi.org/10.1136/bjsports-2017-097608 | Crossref 题名匹配；DOI 直连 403（出版社反爬） |
| 睡眠共识 | Watson et al. 2015, *Recommended Amount of Sleep for a Healthy Adult: AASM/SRS Joint Consensus Statement*, Sleep | https://pubmed.ncbi.nlm.nih.gov/26039963/ | PubMed E-utilities 题名匹配；直连 203 |
| 抗阻训练渐进 | ACSM 2009, *Progression Models in Resistance Training for Healthy Adults*, Med Sci Sports Exerc | https://pubmed.ncbi.nlm.nih.gov/19204579/ | PubMed 题名匹配；直连 203 |
| 运动处方总量 | ACSM 2011, *Quantity and Quality of Exercise…*, Med Sci Sports Exerc | https://pubmed.ncbi.nlm.nih.gov/21694556/ | PubMed 题名匹配；DOI 10.1249/MSS.0b013e318213fefb 经 Crossref 匹配 |
| 中国膳食指南 | 中国营养学会《中国居民膳食指南（2022）》 | http://dg.cnsoc.org/ | 直接访问 200 |
| 营养时间窗 | Aragon & Schoenfeld 2013, *Nutrient timing revisited*, JISSN | https://doi.org/10.1186/1550-2783-10-5 | Crossref 题名匹配；DOI 直连 403 |
| 单餐蛋白剂量 | Schoenfeld & Aragon 2018, *How much protein can the body use in a single meal for muscle-building?*, JISSN | https://doi.org/10.1186/s12970-018-0215-1 | Crossref 题名匹配；DOI 直连 403 |
| BMR 公式误差比较 | Frankenfield et al. 2005, *Comparison of predictive equations for resting metabolic rate…*, J Am Diet Assoc | https://pubmed.ncbi.nlm.nih.gov/15883556/ | PubMed 题名匹配；直连 203 |
| 专业组织 | NSCA 官方网站 | https://www.nsca.com/ | 直连 403（机构站点反爬/网络策略），人工浏览器可访问 |
| 专业组织 | ACSM 官方网站 | https://www.acsm.org/ | 本机网络超时；机构站点 |

### 课程中的证据分层

- **已建立的科学共识（标注「共识」）**：肌肉通过肌腱拉动骨骼；机械张力是肌肥大核心刺激；蛋白质 1.4–2.0 g/kg/天范围；DOMS 高峰 24–72 小时；睡眠 7 小时以上建议；渐进超负荷原则等。
- **仍有争议或需限定（标注「争议」）**：低负荷 vs 高负荷的优劣取决于目标与努力程度；代谢压力/泵感的相对重要性；单餐蛋白质上限的旧说法被高估等。
- **个人经验/实践建议（标注「经验」）**：RIR 2–3 作为新手常用区间、双重渐进的具体加重量幅度、先用高脚杯深蹲学习模式等——属常见教练实践，不是绝对定律。

## 2. 课程插图与动作示意图

- `assets/muscles-front.svg`、`assets/muscles-back.svg`：**本项目原创简化示意图**，基于通用人体解剖知识与 OpenStax 开放教材的概念整理；不是 OpenStax 图片的复制，也不是医学影像。
- 动作分步图（`src/js/svg.js` 的 `POSES`）、器械图标（`MACHINE_ICONS`）、课程可视化（`courseVisual`）与趋势图：全部由本项目用原生 SVG 代码原创绘制；不加载任何外部图片、字体或 CDN。
- 因此无第三方图片版权/授权问题；代价是示意图较简化（见 KNOWN_ISSUES）。

## 3. 动作技术内容来源

53 个动作的起始姿势、步骤、呼吸、发力要点、常见错误、安全注意事项与新手训练量，综合以下公开共识整理并由本项目改写为入门中文表述：

- ACSM 抗阻训练渐进与运动处方立场声明（见上表）
- NSCA 肌力与体能训练通用教学原则
- ExRx 动作分类与肌群对应（站点对自动访问返回 403，未复制其内容或图片）
- MuscleWiki（站点对自动访问返回 403；未复制）
- 常见运动教学共识与康复安全常识

> 动作描述属于一般健身教育信息，不替代教练现场纠正、物理治疗师或医生的个体化评估。

## 4. 视频链接策略

- **没有编造任何单个视频 URL。** 未经人工观看与核验的具体视频链接一律未写入。
- 每个动作提供两个**站内搜索链接**：
  - Bilibili：`https://search.bilibili.com/all?keyword=<动作中文名> 标准动作教学`（53/53 在 2026-12-25 检查为 HTTP 200）
  - YouTube：`https://www.youtube.com/results?search_query=<动作英文名> exercise form tutorial`（结构正确，但在本机网络环境 53/53 连接失败/重置；见 KNOWN_ISSUES）
- 页面明确标注「为搜索链接而非具体视频；具体视频需自行确认动作讲解是否可靠」。

## 5. 食物营养与价格数据

- **营养值**：参考《中国食物成分表（第 6 版）》常见值（中国疾病预防控制中心营养与健康所编著）与 USDA FoodData Central 常见值，按「每份」折算；家常菜、食堂菜、外卖为常见份量的经验估算（尤其食堂荤菜、黄焖鸡、麻辣烫、轻食等油盐差异大）。
- **价格**：2025–2026 年上海城市食堂、外卖、便利店常见零售的**估算区间**，不是实时价格；不同门店/季节/促销变化大。每个食物的 `source` 字段均写明估算性质，页面与 README 重复声明。
- **不做补剂推荐**：未收录蛋白粉、肌酸等补剂作为必需项。
- **预算不足处理**：求解器在给定预算下优先同时接近热量与蛋白质目标；若无法同时达标，返回 `adequate=false`、明确警告与「鼓励达到的最低预算」估算；外卖场景因菜品种类少，¥25 通常只能覆盖一餐，页面明确提示。

## 6. 公式与来源

| 计算器 | 公式 | 来源 | 适用与误差 |
|---|---|---|---|
| BMI | 体重(kg) / 身高(m)² | WHO 超重与肥胖事实表 | 成人筛查；不区分肌肉与脂肪；不适用于孕妇/儿童/运动员 |
| BMR | Mifflin-St Jeor：男 10w + 6.25h − 5a + 5；女同式 − 161 | Mifflin et al. 1990（PMID 2305711）；误差比较 Frankenfield 2005（PMID 15883556） | 健康成人估算；个体误差常 ±10–15% 或更大 |
| TDEE | BMR × 活动系数（1.2 / 1.375 / 1.55 / 1.725 / 1.9） | 常见 ACSM 运动处方分层 | 粗略估算；应以 2–4 周体重趋势校准 |
| 蛋白质需求 | 1.4–2.0 g/kg/天；中位按目标 1.5 / 1.6 / 1.8 g/kg | ISSN 2017（DOI 10.1186/s12970-017-0177-8）；Morton 2018（DOI 10.1136/bjsports-2017-097608） | 健康肾功能成人；肾病等需遵医嘱 |
| 训练容量 | 组数 × 次数 × 重量 | 通用训练学定义（ACSM/NSCA 常用） | 同动作趋势比较；不同动作不可直接比较 |
| 1RM 估算 | 重量 × (1 + 次数/30)（Epley, 1985） | Epley B. Poundage chart（1985，印刷资料）；NSCA 培训常用 | 约 1–10 次较可靠；>10 次误差大；不作为极限挑战依据 |
| 饮食预算 | 预算内组合优化（DP + beam search）+ 最低达标预算 | 本项目算法；食物数据见 §5 | 价格与营养均为估算，不等于医学营养处方 |

## 7. 链接核验记录

- `tests/link-check.json`：2026-12-25 对 122 条外链逐条请求的结果。
  - 参考文献/机构：10 条直接可访问（含 203 的 PubMed）；6 条 403（BMJ、JISSN×3、ACSM、NSCA）——题名与标识符已用 Crossref/PubMed API 核验。
  - 视频搜索：Bilibili 53/53 成功；YouTube 53/53 在本机网络失败（不计作链接内容伪造，但需网络条件允许时使用）。
- 所有页面内跳转（hash 路由）由浏览器端到端测试覆盖（见 `TEST_REPORT.md`）。
