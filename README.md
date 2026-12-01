# 梦幻选秀场 / DRAFT//FORGE

一款运行在 Lamps 平台上的篮球选秀与赛季模拟小游戏。玩家从 450 名现役球员中选秀组建 15 人阵容，选择战术体系、处理赛季关键事件，并模拟完整的 82 场常规赛与季后赛。

项目为纯静态前端，无构建步骤；入口是根目录的 `index.html`。

---

## 目录

- [游戏特色](#游戏特色)
- [玩法流程](#玩法流程)
- [平台能力](#平台能力)
- [快速开始](#快速开始)
- [目录结构](#目录结构)
- [平台接入架构](#平台接入架构)
- [本地调试](#本地调试)
- [打包与发布](#打包与发布)
- [数据与存档](#数据与存档)
- [安全与合规](#安全与合规)
- [常见问题](#常见问题)
- [最近更新](#最近更新)
- [版权说明](#版权说明)

---

## 游戏特色

- **真实球员池**：内置 450 名现役球员数据，按综合能力、位置、年龄、耐久等维度建模。
- **15 轮选秀**：30 支俱乐部、蛇形或固定顺位，选秀过程包含 CPU 自动选人。
- **战术与默契**：均衡、快速转换、外线投射、内线强攻、阵地执行、防守控制、巨星主导 7 套体系；原队友、双核、双塔、空间阵容等羁绊会影响战力。
- **伤病与体力**：年龄、耐久、出场负荷和伤病史共同决定赛季风险。
- **完整赛季**：82 场常规赛、附加赛/季后赛、总决赛、赛季奖项与球员数据榜。
- **56 项成就与挑战**：常规赛胜场、分区排名、季后赛晋级、奖项、默契、传奇球员等。
- **传奇球员**：每队 10 人候选池，可通过激励视频抽取并替换阵容最低能力球员。
- **平台能力**：云存档、常规赛胜场排行榜、激励视频、状态栏安全区。

## 玩法流程

```text
首页
  → 选择俱乐部（东西部 / 赛区）
  → 抽取选秀顺位
  → 15 轮选秀（450 个签位）
  → 阵容总结 / 设置 3 名核心球员与战术
  → 赛季关键事件（3 次决策）
  → 82 场常规赛模拟
  → 季后赛与总决赛
  → 赛季结算 / 成就 / 排行榜
```

游戏状态由 `js/script-02.js` 中的 `state` 管理，主要界面包括：

`home`、`setup`、`lottery`、`draft`、`summary`、`seasonSetup`、`event`、`sim`、`result`、`archive`、`leaderboard`。

---

## 平台能力

所有平台能力都通过官方入口调用，游戏逻辑不直接发网络请求、不自行调用 `callHost`、不向父页面发送广告消息。

| 能力 | 官方入口 | 说明 |
| --- | --- | --- |
| 云存档 | `window.LampsPlatform.saveGameProgress(progress)` / `getGameProgress()` | 保存/读取当前用户最新一条进度；选秀与赛季事件节点自动保存 |
| 排行榜 | `window.LampsPlatform.submitLeaderboardScore(score, gameRankType, dataLoad)` 等 | 常规赛胜场榜，类型固定为 `season_wins` |
| 激励视频 | `window.LampsGame.showRewardedVideo({ source })` | 只走新入口；重抽顺位传 `redraw`，传奇球员传 `legend` |
| 状态栏 | `window.LampsGame.applyStatusBarSafeTop()` / `getStatusBarInfo()` | 写入 `--sat`，顶部 HUD 用 `padding-top: var(--sat)` 避让 |
| 业务请求 | `window.LampsGame.request(options)` | 仅支持 GET/POST；禁止使用 `fetch` / `XMLHttpRequest` 发起业务请求 |

### 激励视频约束

- 只在 `res.ok === true` 时发奖；调用发出或广告开始播放都不算成功。
- 失败展示 `res.message`，没有 message 时使用「观看视频失败，请重试」。
- 同一时间只允许一条激励流程；`code === "2005"` 时不重复调用、不发奖、不立即重试。
- 等待父页面回包的超时为 **180 秒**，不要改回 15 秒。
- `LampsPlatform.showRewardedVideo` 已移除，不要再把广告入口挂到 `LampsPlatform` 上。

### 排行榜

- 榜单类型：`season_wins`
- 分数：常规赛胜场（0–82 的整数）
- 自定义数据：季后赛阶段、分区排名、俱乐部代码、赛季种子
- 首页入口：「常规赛胜场榜」，展示前 50 名、我的最佳排名和榜单总人数

### 状态栏安全区

- 页面 viewport 已包含 `viewport-fit=cover`
- 官方能力包自动写入 `--sat`
- 顶部 HUD `.top` 使用 `padding-top: var(--sat, 0px)`
- 转屏时重新调用 `applyStatusBarSafeTop()`

---

## 快速开始

项目没有依赖安装和构建步骤，只需要一个静态 HTTP 服务。

```bash
# 在项目根目录
python -m http.server 4173 --bind 127.0.0.1
```

### 本地完整体验（推荐）

打开：

```text
http://127.0.0.1:4173/lamps-devtool.html
```

`lamps-devtool.html` 会加载 Lamps 官方开发工具，在 iframe 中运行游戏并 mock 平台能力：

- 云存档：sessionStorage，只保留最新一条
- 排行榜：按 `gameRankType` 分桶
- 激励视频：父页面弹窗，可选择完成 / 不完成
- 状态栏：固定返回高度 44
- 调用日志：右下角「日志」查看每次 call 的成功/失败和参数

### 直接打开游戏入口

```text
http://127.0.0.1:4173/index.html
```

`index.html` 是正式游戏入口，但云存档、排行榜、激励视频和开始组队依赖 Lamps 宿主环境。直接以普通页面打开时，平台能力不可用；本地完整体验请使用上面的开发工具页。

> `lamps-devtool.html` 只用于本地调试，不要作为游戏入口上传平台。

---

## 目录结构

```text
.
├─ index.html                        游戏入口（平台要求位于根目录）
├─ cover.webp                        游戏封面
├─ README.md
├─ css/
│  └─ style-01.css                   全局样式、结算页、排行榜、状态栏安全区
├─ js/
│  ├─ script-01.js                   html2canvas 基础库
│  ├─ script-02.js                   游戏主体：球员数据、选秀、赛季模拟、渲染
│  └─ lamps-game-integration.js      平台能力接入层：云存档、榜单、激励视频、首页入口
├─ assets/
│  ├─ logos/                         30 支球队队徽
│  ├─ inline/                        历史内联资源（背景图等）
│  ├─ game-progress-bridge.js        云存档：父页面通道
│  ├─ game-progress-platform.js      云存档：saveGameProgress / getGameProgress
│  ├─ game-leaderboard-bridge.js     排行榜：父页面通道
│  ├─ game-leaderboard-platform.js   排行榜：提交/读取接口
│  ├─ game-rewarded-video-bridge.js  激励视频：父页面通道
│  ├─ game-rewarded-video-platform.js激励视频：LampsGame.showRewardedVideo（180s）
│  ├─ game-status-bar-bridge.js      状态栏：父页面通道
│  ├─ game-status-bar-platform.js    状态栏：applyStatusBarSafeTop / getStatusBarInfo
│  ├─ request-bridge.js              业务请求：父页面通道
│  └─ request-platform.js            业务请求：LampsGame.request
├─ lamps-config.js                   作品配置（workSessionId / gameId）
├─ lamps-bridge.js                   原生桥：request / track / 广告底层通道
├─ lamps-platform.js                 LampsPlatform：启动参数、埋点、战绩上报等
├─ lamps-bridge_todo.js              多宿主兼容层（VaFuSDK / ColorboxAI 兼容）
├─ lamps-ship-hide.js                上架展示辅助：隐藏非核心入口、拦截外部协议
├─ lamps-ship-hide.css               上架展示辅助样式
├─ lamps-vafu-ready.js               旧动态加载器空桩
└─ lamps-devtool.html                本地平台调试页（勿上传为游戏入口）
```

---

## 平台接入架构

`index.html` 的脚本加载顺序固定：

```text
lamps-config.js
lamps-bridge.js
lamps-platform.js
lamps-bridge_todo.js

game-progress-bridge.js → game-progress-platform.js
game-leaderboard-bridge.js → game-leaderboard-platform.js
game-rewarded-video-bridge.js → game-rewarded-video-platform.js
game-status-bar-bridge.js → game-status-bar-platform.js
request-bridge.js → request-platform.js

css/style-01.css
js/script-01.js
js/script-02.js
js/lamps-game-integration.js
```

约定：

- **bridge 在前，platform 在后**；bridge 提供父页面 `callHost` 通道，platform 暴露游戏入口。
- 已有 `__HOORAH_LAMPS_BRIDGE__.callHost` 时，能力包 bridge 不会覆盖它。
- 进度、排行榜仍走 `window.LampsPlatform`；激励视频只挂 `window.LampsGame`。
- 游戏业务代码不允许自行 `postMessage` 广告消息或直接调用 `callHost`。

### 云存档策略

- 只在选秀（`draft`）和赛季事件（`event`）阶段保存。
- 保存节点：完成抽签、选秀选人、自动选秀、赛季事件选择、赛季结算。
- 连续变化按 3 秒合并写入，避免频繁请求。
- 读档入口：首页「继续云存档」。
- 已完成赛季只写入结果摘要，不恢复比赛现场。

云存档载荷示例：

```json
{
  "v": 1,
  "resume": "draft",
  "club": 16,
  "mode": "snake",
  "slot": 15,
  "seed": "season-xxx",
  "strategy": "balanced",
  "priorities": [201939, 203999, 1629029],
  "picks": [[1628983, "CPU阵容适配"]],
  "legend": { "id": 201939, "replacedPlayerId": 1628983 },
  "eventIndex": 0,
  "eventChoices": []
}
```

### 激励视频场景

| 场景 | source | 触发入口 | 奖励 |
| --- | --- | --- | --- |
| 重抽选秀顺位 | `redraw` | 抽签页「观看激励视频可重抽顺位」 | 重新随机 1–30 顺位 |
| 抽取传奇球员 | `legend` | 总结页「观看激励视频 · 抽取本队传奇」 | 随机传奇球员替换阵容最低能力球员 |

---

## 本地调试

### 启动开发工具

```bash
python -m http.server 4173 --bind 127.0.0.1
```

打开 `http://127.0.0.1:4173/lamps-devtool.html`，确认：

1. iframe 中能看到游戏首页
2. 父页面控制台出现 `[LampsDevTool] 已启动`
3. 右下角出现「日志」「VIP设置」
4. iframe 地址带有 `hoorah=1`

### 建议测试用例

| 能力 | 游戏内操作 | 开发工具预期 |
| --- | --- | --- |
| 云存档 | 首页「继续云存档」；选秀中自动保存 | 日志出现 `getGameProgress` / `saveGameProgress` 且成功 |
| 排行榜 | 完成赛季；首页「常规赛胜场榜」 | `submitLeaderboardScore`、`getLeaderboard` 等成功 |
| 激励视频 | 抽签页重抽、总结页传奇 | 父页面弹广告；完成才发奖，不完成返回 `NOT_REWARDED` |
| 状态栏 | 进入游戏 | `getStatusBarInfo` 返回高度 44；顶部 HUD 不被遮挡 |

### 父页面日志 API

```javascript
window.LampsDevTool.getCallLogs()
window.LampsDevTool.getCallLogs(["showRewardedVideo"])
window.LampsDevTool.clearCallLogs()
window.LampsDevTool.getProgress()
window.LampsDevTool.getLeaderboard("season_wins")
```

> 本地 mock 成功不等于正式 App 或云接口已通，上线前仍需在真实宿主内复测。

---

## 打包与发布

### 打包规则

- ZIP 根目录必须直接包含 `index.html`，不能多套一层文件夹。
- 只打包运行所需文件：`index.html`、`css/`、`js/`、`assets/`、`lamps-*.js`、`lamps-ship-hide.css`、`cover.webp`。
- 不要打包：
  - `.lamps/`（认证 Key、作品 id）
  - `.agents/`（本地开发技能）
  - `vendor/`（已停用的厂商 SDK）
  - `lamps-devtool.html`（本地调试页）
  - `index.original.html`（原始备份）
  - 项目内部文档和元数据

### 上传

开放平台接口：

```text
POST https://lamps-api.hoorahgo.com/creator/openapi/upload
Header: auth_key: <认证 Key>
Body: multipart/form-data
  file=@game.zip
  worksSessionId=<作品 id>     # 更新已有作品
  title=<游戏名称>             # 首次创建时必填
```

认证 Key 只保存在本地 `.lamps/auth-key`，已被 `.gitignore` 排除，禁止写入游戏代码或提交到仓库。作品 id 保存在 `.lamps/work-session-id`，同样不提交。

上传后进入包体质检与审核；结果可通过开放平台作品列表或线上诊断接口查看。

---

## 数据与存档

| 数据 | 位置 | 说明 |
| --- | --- | --- |
| 本机选秀缓存 | `localStorage["draftForgeLocal"]` | 本机缓存写入；云端进度为正式档 |
| 成就档案 | `localStorage["draftForgeAchievementVault:v1:<owner>"]` | owner 为 `player:<puid>` 或 `local:guest` |
| 云存档 | `LampsPlatform.saveGameProgress` | 每个用户每个游戏只有一条最新进度 |
| 排行榜 | `LampsPlatform.submitLeaderboardScore` | 榜单类型 `season_wins` |

云存档、排行榜、激励视频均使用平台官方能力，不使用 `localStorage` 代替云端数据。

---

## 安全与合规

- 不包含用户自由文本输入；所有选择均为预设选项。
- 业务请求统一走 `LampsGame.request` / 原生 `lamps.common.request` 桥，不直连 `fetch`。
- 不伪造宿主 `inApp` 或登录态；未登录/网页预览状态按真实环境展示。
- 不自行拼接外部 App 深链；非 http(s) 协议由展示辅助脚本统一拦截。
- 单个图片资源不超过 500 KB；资源优先使用 WebP/PNG。
- 激励视频只在 `res.ok === true` 时发奖。
- 认证 Key 不进入前端代码、不进入仓库、不在日志中输出。

---

## 常见问题

**Q：直接打开 `index.html` 为什么不能开始组队？**

`index.html` 是正式入口，开始组队和平台能力需要 Lamps 宿主环境。本地请使用 `lamps-devtool.html`，它会在 iframe 中模拟宿主。

**Q：云存档/排行榜显示不可用？**

这两项能力依赖 `LampsPlatform` 的父页面通道。请确认页面运行在 Lamps 宿主或开发工具 iframe 中，并检查 bridge/platform 是否按顺序加载。

**Q：点激励视频没有反应或一直等待？**

激励视频只走 `window.LampsGame.showRewardedVideo`，父页面回包超时为 180 秒。请确认运行环境是 Lamps 宿主/开发工具，并查看日志中是否出现 `showRewardedVideo`。

**Q：为什么榜单入口叫「常规赛胜场榜」而不是「排行榜」？**

平台展示辅助脚本会按文案隐藏部分入口，避免使用容易被隐藏的「排行榜」字样。

**Q：旧版 `LampsPlatform.showRewardedVideo` 还能用吗？**

不能。广告入口已迁移到 `window.LampsGame.showRewardedVideo`，`LampsPlatform.showRewardedVideo` 已移除。进度、榜单等其他能力仍使用 `LampsPlatform`。

---

## 最近更新

- **激励视频迁移**：游戏逻辑统一走 `window.LampsGame.showRewardedVideo`，移除 `LampsPlatform.showRewardedVideo`、旧厂商广告处理函数与伪造环境逻辑。
- **平台能力接入**：云存档（选秀 + 赛季事件续玩）、常规赛胜场排行榜、激励视频、状态栏安全区、业务请求能力包。
- **合规整改**：移除直连 fetch、外部深链、伪造 inApp/登录态；请求统一走平台桥。
- **品牌与文案清理**：移除旧品牌登录/发帖入口，结算页不再显示发帖按钮；玩家区改为中性化文案。
- **界面调整**：左上角品牌改为明确的返回按钮样式；榜单页与状态栏适配移动端。

---

## 版权说明

- 球员与球队名称、标识、相关数据仅用于游戏演示，版权归各自权利人所有。
- 本项目仅用于学习和展示，不代表任何官方立场。
- 第三方基础库遵循其各自许可证。
