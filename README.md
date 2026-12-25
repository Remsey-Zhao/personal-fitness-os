# Personal Fitness OS · 个人健身学习与成长系统

**离线优先的个人健身学习与成长系统：把「今天练什么、怎么吃、为什么这样练、如何记住、如何长期追踪」装进一个可直接打开的单文件网页。**

<p>
  <a href="https://remsey-zhao.github.io/personal-fitness-os/"><img src="https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-%E7%82%B9%E5%BC%80%E5%8D%B3%E7%94%A8-22c55e?style=for-the-badge" alt="在线体验"></a>
  <a href="https://remsey-zhao.github.io/personal-fitness-os/Personal_Fitness_OS.html"><img src="https://img.shields.io/badge/%E4%B8%8B%E8%BD%BD%E5%8D%95%E6%96%87%E4%BB%B6-463%20KB-0ea5e9?style=for-the-badge&logo=html5&logoColor=white" alt="下载单文件"></a>
  <a href="https://github.com/Remsey-Zhao/personal-fitness-os/releases/latest"><img src="https://img.shields.io/github/v/release/Remsey-Zhao/personal-fitness-os?style=for-the-badge&label=Release&color=22c55e" alt="最新 Release"></a>
</p>

![License](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)
![单文件](https://img.shields.io/badge/%E5%8D%95%E6%96%87%E4%BB%B6-463%20KB-1f2937?style=flat-square)
![零依赖](https://img.shields.io/badge/%E4%BE%9D%E8%B5%96-%E9%9B%B6-1f2937?style=flat-square)
![离线可用](https://img.shields.io/badge/%E7%A6%BB%E7%BA%BF-%E5%8F%AF%E7%94%A8-1f2937?style=flat-square)
![数据仅存本机](https://img.shields.io/badge/%E6%95%B0%E6%8D%AE-%E4%BB%85%E5%AD%98%E6%9C%AC%E6%9C%BA%E6%B5%8F%E8%A7%88%E5%99%A8-1f2937?style=flat-square)

> **在线访问（可直接分享）：<https://remsey-zhao.github.io/personal-fitness-os/>**  
> 也可以下载单文件 [Personal_Fitness_OS.html](./Personal_Fitness_OS.html) 离线使用，或到 [Releases](https://github.com/Remsey-Zhao/personal-fitness-os/releases/latest) 下载正式版本。页面不需要登录、没有后端；你的身体数据只保存在你自己的浏览器里。

![桌面端首页](./screenshots/dashboard-desktop.png)

| 肌肉图谱 | 实时训练模式 |
|---|---|
| ![肌肉图谱](./screenshots/anatomy-desktop.png) | ![训练模式](./screenshots/workout-desktop.png) |

<p><img src="./screenshots/dashboard-mobile.png" alt="手机端首页" width="260"></p>

---


面向零基础健身者的离线个人健身学习与执行系统：把「今天练什么、怎么吃、为什么这样练、如何记住、如何长期追踪」放进一个可直接双击打开的单文件网页里。

- 交付主文件：**`Personal_Fitness_OS.html`**（约 463 KB，单文件、无外部依赖、可离线运行）
- 版本 / 日期：v1.0.0 · 2026-12-25
- 设计目标：科学准确、低维护、离线优先、隐私优先（身体数据只保存在本机浏览器，不上传服务器）

---

## 一、如何打开

1. 双击 `Personal_Fitness_OS.html`，用 **Safari** 或 **Chrome** 打开即可，不需要启动服务器或安装软件。
2. 首次打开会弹出「欢迎使用」设置框：填写生理性别、年龄、身高、体重、目标、每周训练天数、器械条件（健身房 / 居家）与饮食预算。
   - 这些数据只写入本机浏览器 LocalStorage，用于计算 BMR、TDEE、蛋白质目标与训练计划。
   - 不填身高/体重/年龄时，系统**不会**用默认体重编造个性化结果；Dashboard 与饮食模块会提示先填写。
   - 可以点「稍后再填」，之后在右上角「我的数据」或 `#/settings` 补填。
3. 开始使用：在首页点击「开始训练」→ 完成每一组并填写实际次数、重量与 RIR → 自动进入组间休息倒计时 → 完成后自动保存到训练记录与成长档案。
4. 数据备份：进入「我的数据」→「导出 JSON」生成备份文件；在新设备用「导入 JSON」恢复。

> **浏览器本地存储提示**：数据保存在当前浏览器的 LocalStorage（`pfo_state_v1`）。清除浏览器数据、使用无痕模式或更换浏览器/设备时不会带过去，请先导出 JSON。个别浏览器对 `file://` 的本地存储限制不同；若刷新后数据未保留，请改用 Chrome/Safari 正常窗口打开，或用任意本机静态服务器打开同一文件（代码无需修改）。

---

## 二、交付目录

```
Personal_Fitness_OS_交付/
├── Personal_Fitness_OS.html      # 可直接双击打开的单文件成品（CSS/JS/数据/SVG 全部内联）
├── LICENSE                       # MIT 开源许可证
├── README.md                     # 本文件
├── TEST_REPORT.md                # 测试报告（含自动化与浏览器端到端结果、修复记录）
├── SOURCES.md                    # 科学参考资料、数据来源、链接核验状态与授权说明
├── KNOWN_ISSUES.md               # 已知限制与后续优化建议
├── build.mjs                     # 构建脚本：把 src/ + data/ + assets/ 打包成单文件 HTML
├── assets/
│   ├── muscles-front.svg         # 原创正面肌肉示意图（18 个肌群位点，可点击）
│   └── muscles-back.svg          # 原创背面肌肉示意图
├── screenshots/                  # 预览截图（桌面 / 手机）与 GitHub 社交分享图 social-preview.png（1280×640）
├── data/                         # 模块化数据（JSON）
│   ├── muscles.json              # 18 块肌肉：位置/功能/发力/错误/协同/推荐动作
│   ├── exercises.json            # 53 个动作（含 12 个重点动作）完整字段
│   ├── machines.json             # 12 类健身房器械
│   ├── foods.json                # 31 种常见食物（营养 + 估算价格）
│   ├── courses.json              # 10 章运动科学课程 + 30 道课后测试
│   ├── references.json           # 16 条参考文献（DOI/PMID/机构页面）
│   ├── plan.json                 # 12 周路线图 + 每周 2/3/4 练方案
│   ├── safety.json               # 安全与恢复内容
│   └── cards_extra.json          # 31 张补充记忆卡（判断/营养/原理/安全）
├── src/                          # 完整模块化源代码
│   ├── index.html                # 页面外壳模板
│   ├── styles.css                # 设计系统：深/浅色、桌面侧边栏、手机底部导航、响应式
│   └── js/
│       ├── core.js               # 状态存储、计算、计划、饮食求解、记忆卡与间隔重复算法
│       ├── svg.js                # 动作分步示意图 / 器械图标 / 课程可视化 / 趋势图（原创 SVG）
│       ├── views.js              # 12 个功能模块的视图渲染
│       ├── workout.js            # 实时训练专注模式（计时、休息、替换、跳过、总结）
│       └── app.js                # 路由、搜索、全局操作、导入导出、主题、初始化
└── tests/
    ├── test_core.mjs             # 核心逻辑单元/数据一致性测试（17 项）
    ├── test_browser.mjs          # 真实 WebKit 浏览器端到端测试（57 项）
    ├── test_extra.mjs            # 训练高级路径测试（8 项）
    ├── link-check.mjs            # 外链检查脚本
    ├── browser-test-results.json # 浏览器测试结果
    ├── extra-test-results.json   # 训练高级路径测试结果
    ├── link-check.json           # 122 条外链核验结果
    └── screenshots/              # 桌面 1440px 与手机 390px 的真实截图（24 张）
```

> 修改数据或代码后重新构建：`bun build.mjs`（在交付目录内执行）。构建脚本会重新生成同目录的 `Personal_Fitness_OS.html`。

---

## 三、12 大模块与用法

| # | 模块 | 入口 | 关键能力 |
|---|---|---|---|
| 01 | 今日训练驾驶舱 | `#/dashboard` | 今天练哪些肌肉/动作、组数次数、休息、预计时长（随周次自动调整）、今日饮食方案、蛋白质目标、¥25 预算、饮水/睡眠/蛋白质快速记录、今日与本周完成进度、下一次训练、一键开始训练 |
| 02 | 交互式人体肌肉地图 | `#/anatomy` | 正面/背面可点击 SVG（18 个位点）；点击或键盘选择后显示中英文名、位置、功能、发力方式、推荐动作、常见错误、协同肌群 |
| 03 | 健身动作百科 | `#/exercises` | 53 个动作，按徒手/哑铃/杠铃/固定器械/绳索分类；搜索 + 分类筛选；12 个重点动作带「正确要点 vs 常见错误」对照；每个动作含分步示意、视频搜索、起始姿势、步骤、呼吸、发力、错误、安全、新手训练量、替代动作、难度 |
| 04 | 健身房器械识别指南 | `#/machines` | 12 类器械的原创示意图 + 用途、如何认出、调节方法、使用步骤、注意事项 |
| 05 | 科学训练计划 | `#/plan` | 每周 2/3/4 练（全身 A/B、全身 A/B/C、上下肢分化）、居家自动替换为徒手/哑铃动作；12 周成长路线图（每周学习目标、训练内容、技术掌握要求、恢复要求、进阶条件）；当前周与计划进度 |
| 06 | 实时训练模式 | 点击「开始训练」 | 全屏专注：当前动作/示意图/目标、每组实际次数/重量/RIR、组间休息倒计时（可 +30 秒/跳过）、上一次同动作记录、下一动作提示、跳过/替换/提前结束/完成总结；每步自动保存，中途退出可恢复 |
| 07 | ¥25 低预算饮食系统 | `#/diet` | 31 种食物（食堂/外卖/便利店/通用）；预算可调（默认 25 元）；食堂版/外卖版/便利店版/混合版；热量/蛋白/碳水/脂肪/每元蛋白；预算不足时明确提示并给出「达标所需最低预算」；食物库展示参考价区间、营养、每元蛋白与来源说明 |
| 08 | 运动科学知识学院 | `#/academy` | 10 章课程：小白版 + 科学原理进阶版、可视化图表、生活化类比、要点总结、参考资料、3 题课后测试（标注共识/争议/经验）与章节完成标记 |
| 09 | 知识记忆训练 | `#/cards` | 246 张卡片（肌肉位置/功能、动作与肌群、动作名称、器械示意图识别、食物蛋白、营养/训练原理/安全判断、课程测试）；先揭晓答案才能自评；Again/Hard/Good/Easy 间隔重复；错题本、收藏、掌握度与正确率统计 |
| 10 | 身体成长档案 | `#/body` | 记录体重、腰围、胸围、臂围、睡眠、主观疲劳、蛋白质、饮食花费；自动生成体重/围度折线图与训练容量柱状图；保留训练记录明细；提示短期波动不等于脂肪/肌肉变化 |
| 11 | 健身计算器 | `#/tools` | BMI（WHO）、BMR（Mifflin-St Jeor）、TDEE、蛋白质需求、饮食预算可行性、训练容量、1RM（Epley）估算；每项标注公式、来源、适用条件与误差；缺失输入不生成结果 |
| 12 | 安全与恢复 | `#/safety` | 正常训练反应 vs 需警惕信号对照、5–10 分钟热身流程、恢复要点、何时立即停止并求助；显著声明不替代医疗建议 |

其他全局功能：顶部关键词搜索（肌肉/动作/器械/课程/食物，快捷键 `/`）、深色/浅色模式切换、桌面左侧导航 + 手机底部 5 项导航（「更多」打开全部功能）、JSON 导出/导入、清空数据（二次确认）。

---

## 四、推荐使用路径（零基础 12 周）

1. **先填数据**：设置性别、年龄、身高、体重、目标（一般健康/增肌/减脂）、每周 2–3 练、器械条件与预算。
2. **第 1 周**：读学院第 1、2、7 章；看动作百科里当天动作的示意与错误；按 RIR 3–4 完成训练，不追重量。
3. **每次训练**：从 Dashboard 一键开始，填写真实次数/重量/RIR；组间休息按倒计时；训练结束看总结。
4. **每天饮食**：在饮食页查看当天组合；预算不足时按提示提高预算或换蛋白来源；在 Dashboard 记录饮水与睡眠。
5. **每天 5–10 分钟记忆训练**：优先「今日复习」，答错的用「仅错题」重练；先自己回答再看解析。
6. **每周**：在成长档案记录一次体重/腰围（同条件测量）；不要因单日波动改变计划。
7. **每 4 周**：按计划页复盘：出勤率、动作技术、重量/次数趋势、睡眠与关节感受；每 4–8 周或状态差时安排减量周。
8. **第 12 周**：完成减量复盘，读学院第 10 章，尝试用自己的目标/频率重写下一周期计划。

---

## 五、科学边界与重要声明

- **不虚构身体数据**：页面不预填任何身高、体重、体脂率、运动能力。所有个体化数字都来自你在设置中填写的数据或计算器输入。
- **公式是估算**：BMR/TDEE 公式存在 ±10–15% 或更大个体误差；1RM 的 Epley 公式在 1–10 次较可靠；BMI 不区分肌肉与脂肪。
- **饮食价格是估算**：价格是 2025–2026 年上海城市食堂/外卖/便利店的参考区间，**不是实时价格**；营养值参考《中国食物成分表（第 6 版）》与 USDA 常见值，实际菜品油盐份量差异大。
- **25 元未必够**：对体重较大的用户，¥25 可能无法同时满足热量与蛋白质目标。系统会明确显示「预算不足示意组合」与「达标建议最低预算」，不会把不足方案伪装成达标方案。
- **不强制补剂**：不要求购买蛋白粉、肌酸或任何补剂；食物优先。
- **不是医疗建议**：有心血管、代谢、骨关节疾病、既往手术、妊娠等情况，请先咨询医生或注册营养师/物理治疗师。训练中出现胸痛、眩晕、关节尖锐痛、放射性麻木等请立即停止并求助。
- **动作视频链接**：为避免编造无法核验的单个视频 URL，每个动作提供 **Bilibili / YouTube 站内搜索链接**（Bilibili 53/53 在测试时 HTTP 200；YouTube 在本机网络环境不可直接连通，见 KNOWN_ISSUES）。请自行选择讲解完整、可靠的教学视频。
- **示意图不是照片**：肌肉图与动作图均为本项目原创 SVG 简化示意，用于理解位置与运动模式，不是医学影像或实拍；不替代现场教练纠正。

---

## 六、隐私与数据

- 所有用户数据只保存在当前浏览器 LocalStorage 的 `pfo_state_v1` 键中：个人设置、每日饮水/睡眠/蛋白、身体记录、训练历史、课程进度、记忆卡状态、背单词式复习计划。
- 页面不发起任何网络请求（除你主动点击外部参考资料/视频搜索链接）；无账号、无后端、无数据库、无统计脚本。
- 导出 JSON 备份包含全部本机数据；请自行妥善保管（其中可能包含你的身体数据）。

---

## 七、开发与测试

```bash
cd Personal_Fitness_OS_交付

# 1) 重新构建单文件（修改 src/、data/、assets/ 之后）
bun build.mjs

# 2) 核心逻辑与数据一致性测试
bun tests/test_core.mjs

# 3) 真实 WebKit 浏览器端到端测试（会重写 tests/screenshots 与 browser-test-results.json）
bun tests/test_browser.mjs

# 4) 训练高级路径测试（替换/跳过/提前结束/恢复）
bun tests/test_extra.mjs

# 5) 外链检查（重写 tests/link-check.json）
bun tests/link-check.mjs
```

完整测试结果、环境、缺陷修复记录见 **`TEST_REPORT.md`**；来源与授权见 **`SOURCES.md`**；限制与后续优化见 **`KNOWN_ISSUES.md`**。

---

## 八、技术栈

- HTML5 + CSS3（CSS 变量主题、容器内自适应、`prefers-reduced-motion`、打印样式）
- 原生 JavaScript（无框架、无运行时依赖、无构建依赖）
- 内联 SVG（自绘解剖示意、动作示意、器械图标、课程图表、趋势图）
- LocalStorage 持久化 + JSON 导入/导出
- 构建：Bun 脚本（`build.mjs`）把 `src/`、`data/`、`assets/` 内联为单文件 HTML
- 测试：Bun 运行时 + WebKit WebView（桌面 1440×1000、手机 390×844、以及 320px 溢出检查）

---

## 九、开源许可证

- 本项目的源代码、文档与原创内容（含原创 SVG 示意图、课程与记忆卡文案）采用 [MIT License](./LICENSE) 开源：你可以自由使用、修改、再发布，只需保留版权声明与许可证文本。
- [SOURCES.md](./SOURCES.md) 列出的第三方参考文献、开放教材与数据来源仍归各自原作者 / 机构所有，并遵循其原有许可（如 OpenStax 教材为 CC BY 4.0）；本项目仅作引用与转述，不重新授权这些第三方内容。
- 本项目不构成医疗建议；使用前请阅读「五、科学边界与重要声明」。
