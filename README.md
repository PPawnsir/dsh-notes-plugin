[English](README.en.md) | **中文**

<div align="center">

# 📝 dsh-notes-plugin

**把 Agent 会话里「聊完就丢」的决策与约定，沉淀成本地 Markdown 笔记**

自动注入系统提示 · 可派发待办给活跃会话 · 选区一键摘录 · 纯本地 Markdown 不上传

[![npm version](https://img.shields.io/npm/v/dsh-notes-plugin.svg)](https://www.npmjs.com/package/dsh-notes-plugin)
[![npm downloads](https://img.shields.io/npm/dw/dsh-notes-plugin.svg)](https://www.npmjs.com/package/dsh-notes-plugin)
[![node](https://img.shields.io/node/v/dsh-notes-plugin.svg)](https://www.npmjs.com/package/dsh-notes-plugin)
[![license](https://img.shields.io/npm/l/dsh-notes-plugin.svg)](https://github.com/PPawnsir/dsh-notes-plugin/blob/main/LICENSE)
![category](https://img.shields.io/badge/awesome--dsh--plugin-workflow-blue)

<img src="packages/dsh-notes-plugin/docs/screenshot-panel.png" alt="dsh-notes-plugin 笔记面板" width="820">

**交互演示** <br>
<img src="packages/dsh-notes-plugin/docs/demo.gif" alt="dsh-notes-plugin 交互演示" width="820">

</div>

## 版本适配（dsh-notes ↔ DSH）

DSH 更新频繁，插件各版本能力与适配范围不同，**升级插件前请对照下表**。声明范围来自 `peerDependencies`（npm 安装时强制校验），「实测基线」是该版本开发与回归所用的 DSH 版本：

| 插件版本 | 发布 | 声明适配 DSH | 实测基线 | 要点 |
| --- | --- | --- | --- | --- |
| **0.6.11** | 2026-12-19 | `^0.1.7 \| 0.2.0-rc.2 \| 0.2.1-rc.2 \| 0.2.1-rc.3 \| 0.2.1-rc.5 \| 0.2.2-rc.1 \| 0.2.2-rc.5 \| ^0.2.0 \| ^0.3.0-rc.4` | **0.3.0-rc.4** | 宿主适配与回执可靠性补丁：peer 显式覆盖 DSH 0.3.0-rc.4（保留旧范围、零 version exemption），真实宿主 notes row 与五个 Client Slot 均 active，note_search/note_get 实测可用；纳入 `410a244` 的 agent/error 诚实终态（done=false/status=error/receipt=error + code/message + schedule.lastError + ❌ 执行记录，后续 idle 不覆盖，正常 idle/manual 不回归）；修复单篇导出 e2e 在下载落盘后才观察 2200ms toast 的竞态（等待提前并与下载并发，产品提示时长与断言语义不变）；门禁 core 228/0 · check 1341/0 · e2e 667/0，build-dist 可复现、生成产物零漂移；匿名 HTTP 401 为新版 WebServer required-auth 预期反证，不关闭鉴权 |
| **0.6.10** | 2026-11-30 | `^0.1.7 \| 0.2.0-rc.2 \| 0.2.1-rc.2 \| 0.2.1-rc.3 \| 0.2.1-rc.5 \| 0.2.2-rc.1 \| 0.2.2-rc.5 \| ^0.2.0` | **0.2.2-rc.5** | 运行时自包含补丁（纯 wasm vendor 嵌入批次 + 合并按钮可达性）：**发布包零 npm 运行时依赖**（根构建依赖全部转入 devDependencies、删除双侧 dependencies/overrides/stubs；react 与 @deepseek-ai/dsh peers 标 optional——独立消费者安装不再被拉原生栈；files 白名单携带 vendor 目录）+ **32 个纯 wasm vendor 工件随包分发**（13,036,445B，LICENSE/SHA-256/体积 manifest 锁完整性；transformers/ORT/wasmPaths 全走包内 file URL 解析、删除消费者裸引回退，ORT 全局槽位/numThreads=1/镜像链不变）+ **真实新消费者实证**（真实 tarball→干净目录 `pnpm add`：零审批、零 .node/@img/onnxruntime-node/sharp 原生工件，安装目录内直接产出 dim=512 真 embedding——同路径 0.6.9 为 exit=1 且拉出 1127.7MB 原生依赖树）+ **干净 CI 与 LF 可移植**（release.yml 在 build-dist 前 `npm ci --ignore-scripts`——干净检出先装 devDependencies、不跑任何原生 lifecycle script；check 修复工作区硬编码与 SET_GROUPS LF eval 共 4 处，测试套件跨平台便携）+ **多选合并禁用态动态提示**（0/1 篇按钮 title+aria-label「至少选择两篇笔记才能合并」、≥2 篇「将所选 N 篇合并为一篇」——app/client/原型三端同构，n<2 禁用逻辑不变）；门禁 core 226/0 · check 1335→1337 · e2e 651→667（71→72 用例，新例覆盖禁用提示三态+弹卡取消零误归档）；peer 声明范围不变 |
| **0.6.9** | 2026-11-25 | `^0.1.7 \| 0.2.0-rc.2 \| 0.2.1-rc.2 \| 0.2.1-rc.3 \| 0.2.1-rc.5 \| 0.2.2-rc.1 \| 0.2.2-rc.5 \| ^0.2.0` | **0.2.2-rc.5** | 修复补丁（会话头部注入清单弹层）：📎N 弹层不再被宿主 titleCluster 的 **mask-image + overflow:clip** 双重裁切——终态为命令式 portal 直挂 `document.body`（fixed 单体不足）+ 按按钮 rect 计算 border-box 坐标与视口边界 + 弹层类名自身加入主令牌域（恢复不透明背景/描边/圆角/阴影）+ 点外/Esc/会话切换清理；check 1333→1335（坐标/portal/令牌锚）· e2e 649→651（mask+clip+限高命中与视觉外壳锁，旧产物反证必红）；三轮 Verifier 终轮真机全绿 |
| **0.6.8** | 2026-11-25 | `^0.1.7 \| 0.2.0-rc.2 \| 0.2.1-rc.2 \| 0.2.1-rc.3 \| 0.2.1-rc.5 \| 0.2.2-rc.1 \| 0.2.2-rc.5 \| ^0.2.0` | **0.2.2-rc.5** | 功能补丁（参数链诊断）：**note_manage.create 入口无正文参数画像**（非法入参写 `_note-create-diag.log`，单行 JSON/200 行滚动/异常静默非阻塞，只记 keys/own/type/len/sessionIdType/reason，绝不记正文或完整 cwd）+ **missing/empty-string/wrong-type 精确错误分类**（保留原错误前缀；非字符串真值按 string 契约收紧）+ 7 条行为断言与 Verifier 独立边界探针；重启后活体 DIAG 生效；上游 agent/RPC 丢参根因仍待原始失败请求，不宣称已修复；check 1326→1333 · e2e 649（71 用例） |
| **0.6.7** | 2026-11-23 | `^0.1.7 \| 0.2.0-rc.2 \| 0.2.1-rc.2 \| 0.2.1-rc.3 \| 0.2.1-rc.5 \| 0.2.2-rc.1 \| 0.2.2-rc.5 \| ^0.2.0` | **0.2.2-rc.5** | 宿主适配补丁：DSH 0.2.2-rc.5 升级回归全绿（逐项核对 rc.1→rc.5 升级指南，账号/Forge/CUA/终端/搜索与拒答码等变更均不触及插件引用面；活体探针——笔记 RPC 正常、Client 五个挂载点全部 active；门禁——build-dist 零漂移 + core 226/0 + check 1326/0 + e2e 649/0·71 用例）+ peer 声明显式枚举 0.2.2-rc.5；功能面与 0.6.6 完全一致 |
| **0.6.6** | 2026-11-16 | `^0.1.7 \| 0.2.0-rc.2 \| 0.2.1-rc.2 \| 0.2.1-rc.3 \| 0.2.1-rc.5 \| 0.2.2-rc.1 \| ^0.2.0` | **0.2.2-rc.1** | 宿主适配补丁：DSH 0.2.2-rc.1 深度自检全绿（活体探针——笔记 RPC 全链在用、巡检派发 17:35 发→17:41 双回执 idle 新宿主上完整闭环、执行记录 20 篇在册；门禁——build-dist 零漂移 + check 1326/0 + e2e 649/0·71 用例，首跑 1 例时序 flake 单跑与复跑均绿）+ peer 声明显式枚举 0.2.2-rc.1；功能面与 0.6.5 完全一致；check 1326 · e2e 649（71 用例） |
| **0.6.5** | 2026-11-06 | `^0.1.7 \| 0.2.0-rc.2 \| 0.2.1-rc.2 \| 0.2.1-rc.3 \| 0.2.1-rc.5 \| ^0.2.0` | **0.2.1-rc.5** | 功能补丁（用户反馈驱动）：**挂载弹层加「注入范围」区**——已挂载笔记可直接在挂载/编辑挂载弹层里勾选追加目标会话（按工作区分组多选、存量范围预勾、不碰范围不传参零迁移；notes-mount 扩可选 injectTo——归一短 id、非法整体拒绝错得安全；此前「二次挂载到另一会话」须绕道编辑器 scope chip）；check 1319→1326（新节 142 七断言）· e2e 645→649（70→71 用例） |
| **0.6.4** | 2026-11-02 | `^0.1.7 \| 0.2.0-rc.2 \| 0.2.1-rc.2 \| 0.2.1-rc.3 \| 0.2.1-rc.5 \| ^0.2.0` | **0.2.1-rc.5** | 宿主适配 + 回执可靠性补丁：**⋯ 溢出菜单 fixed 定位化**（行动区折行后 ⋯ 落最左端不再被树栏遮蔽——开菜单按触发钮 rect 计算坐标，左缘越界则翻转左对齐，双端同构 + 视口钳制）+ **派发回执诊断探针与防御兜底**（rc.5 上曾出现「执行成功但回执不闭合」：新增 `notes/_dispatch-diag.log` 四类诊断行（订阅建立/订阅失败/事件现场/无 sid，单行 JSON 200 行滚动）+ sid 六形态兜底 + 无 sid 时延迟扫描仅确认 idle 才闭合，宁漏勿错；重启后连续两次实测 27.9s / 5.7s 正常闭合）+ peer 声明显式枚举 rc.5；check 1314→1319（新节 141 五断言）· e2e 645（70 用例） |
| **0.6.3** | 2026-10-24 | `^0.1.7 \| 0.2.0-rc.2 \| 0.2.1-rc.2 \| 0.2.1-rc.3 \| ^0.2.0` | **0.2.1-rc.3** | 宿主适配补丁：DSH 0.2.1-rc.3 全链实测（API 面逐项核实 + 活体四探针——RPC/会话枚举/定时触发准时/休眠唤醒+idle 回执+快 idle 标注生产正确）+ peer 声明显式枚举 rc.3；功能面与 0.6.2 完全一致；check 1309 · e2e 641（69 用例） |
| **0.6.2** | 2026-10-24 | `^0.1.7 \| 0.2.0-rc.2 \| 0.2.1-rc.2 \| ^0.2.0` | **0.2.1-rc.2** | 维护补丁（用户实测 + 主窗口日评估双驱动）：**反链超限折叠**（默认前 8 条 +「展开其余 N 条 ▾/收起 ▴」切换行，折叠态锚定笔记 id 不持久化——枢纽笔记不再挤没内容区，双端同构）+ **派发回执快 idle 可疑标注**（派发→回执 <60s 秒级闭合记 `idle-fast` + 执行记录「⚠ Ns 秒回」行——定时任务静默蒸发的假阳性回执从此一眼可见，照常闭合不阻塞）+ **宿主 0.2.1-rc.2 适配**（peer 声明显式枚举 + 适配确认条 + check 防漏锚）；check 1295→1309 · e2e 641（69 用例） |
| **0.6.1** | 2026-10-14 | `^0.1.7 \| 0.2.0-rc.2 \| ^0.2.0` | **0.2.0-rc.2** | 维护补丁（健壮性 / 安全闸 / 文档，零新语法零新形态）：**文档安全写侧闭环**（掩码回写守卫——`note_get` 掩码态正文回写=整体拒绝不落盘 + 自救指引，机密区整块占位与行级敏感占位双形态判定；巡检自伤事故实证驱动）+ **机密读取记录查看入口**（设置「数据与存储」组，reveal 审计环形缓冲最近 100 条，双端）+ **向量层卫生**（启动对账——重启漏索引自愈 +「上次构建」重启不丢 + pendingErr 分键 + indexable N≡M 口径）+ **检索精修**（İ/ß/ﬁ Unicode 摘要偏移修复 + 短查询压制阈值真模型实证保持 + 存量键清理）+ **README 双语「宿主能力依赖」表**（功能 × 宿主版本 × 缺席行为，版本号实证钉验）；check 1269→1295 · e2e 624→641（67→69 用例） |
| **0.6.0** | 2026-10-12 | `^0.1.7 \| 0.2.0-rc.2 \| ^0.2.0` | **0.2.0-rc.2** | 大版本·机密区间（文档安全批次 S2-S6 六卡）：**```secret 围栏机密标记**（选区一键包 fence，工具栏 / 右键 / `Ctrl+Shift+S` 三入口，面板三件套同构）+ **编辑器双模遮蔽**（富文本模糊岛 + 源码模式不透明遮蔽块，点击揭示约 10 秒自动回蔽、揭示态可编辑——遮蔽纯渲染层红线：`textarea.value` 永存真原文，保存往返逐字节断言锁定）+ **十面消费管线避让**（注入 / `note_get`（缺省打码 + spanCount）/ 检索 / 摘要 / 向量索引 / AI 整理 / 导出（含单导出 + includeSecret 开关）/ 派发载荷 / 体检 / 选区——机密永不裸奔）+ **reveal 门禁**（agent 读机密须先 `ask_user_question` 征得用户同意，每次 reveal 记进程审计日志——纪律门禁非密码学边界，诚实标注）+ **保存时自动检测疑似凭据建议**（一键标记 / 忽略，绝不自动改写正文；设置卡「数据与存储」组全局开关缺省开，仅管建议不管保护）；check 1223→1269 · e2e 581→624（61→67 用例） |
| **0.5.0** | 2026-10-10 | `^0.1.7 \| 0.2.0-rc.2 \| ^0.2.0` | **0.2.0-rc.2** | 大版本·语义检索（主批次四卡 + 真机冒烟驱动的 P0-P2 修复与 R1-R3 架构修订）：**本地语义检索**（bge-small-zh 向量嵌入与文本通道 RRF(k=60) 融合排序——词面零重叠的概念查询也能召回；嵌入/索引/查询全在 host 进程闭环：onnxruntime-web 纯 wasm 零原生依赖，浏览器纯消费端，正文不出机器）+ **保存即嵌入**（2s 防抖微批，保存→可搜 <5s）+ **「构建索引」后台异步全库重建**（立即返回 + 状态行轮询进度 + 真失败 sticky 报错）+ **搜索摘要行 + 命中高亮 + 「语义」徽标**（`note_search` 同步带摘要）+ **语义设置区**（总开关缺省关闭零成本；模型 23MB host 侧按需下载，镜像链 hf-mirror→HF；敏感与 sys 机器笔记永不入索引）+ 定时调度唤醒休眠目标（agents.resume）+ 挂载行随目标笔记 injectTo 过滤；check 1111→1223 · e2e 529→581（61 用例） |
| **0.4.8** | 2026-10-08 | `^0.1.7 \| 0.2.0-rc.2 \| ^0.2.0` | **0.2.0-rc.2** | 七卡（UX 重构专批 + 测试网信任章，UX 巡检 R1/R2 候选清账）：**双链 `[[` 输入补全**（源码模式光标处候选下拉，内存搜索零 RPC，键盘边界锁）+ **三重分类收敛**（主题并入标签——读侧 effTags 虚拟合并零迁移风险、写侧惰性落盘、侧栏「主题」树改「标签」树多值分组、编辑器标签增删控件）+ **笔记行右键菜单**（移动到…树形子层/置顶/派发/删除）+ **设置弹窗分组导航**（七组 rail + 窄宽 chips + scroll-spy）+ **语言切换上顶栏**（🌐 中文/English 两态直切，设置项下线）+ **mock/宿主契约对齐审计**（17 处漂移修复 + 常驻闸：注册对等/键集活体 36 探针/过滤矩阵 12 组/豁免清单——host 加 RPC 忘同步 mock 即红）+ 注入管理窄宽溢出双修复；check 1050→1111 · e2e 359→529（51 用例，含面板真机通道） |
| **0.4.7** | 2026-10-08 | `^0.1.7 \| 0.2.0-rc.2 \| ^0.2.0` | **0.2.0-rc.2** | 七卡（用户实测驱动，6 个真 bug 活机钓出）：**调度稳定性**（锚定任务首触永不触发 P0 热修 + 同名任务专属会话按笔记 id 尾缀判别不再冒领）+ **专属会话权限预设**（schedule 第 10 键 `preset` 完全/受限两档显式声明 + 创建透传宿主 permissionPresets + 派发弹窗权限下拉与「无界面会话」提示行）+ **AI 整理专题**（整理中遮罩/失败驻留条/超限前置校验 + 长度上限按模型自适应且可配 `organizeMaxChars`）+ **约定体检超时 8s→120s** + **编辑器数据安全**（关闭瞬间在途编辑 flush + 失败态双端统一红点「加载失败」+ 源码模式在途窗补锁）+ **面板 e2e 通道通车**（mock 挂载 harness + React vendor，面板真机用例入网，kind 滞后/组分页等带病发版路径入锁）+ UX 打磨（设置粘性保存条/长说明收折/顶栏封板溢出菜单/组尾加载行键盘可达/三态 ⓘ）+ 遥测上报退避与 /dsh-notes 慢请求诊断钩；check 1007→1050 · e2e 231→359（39 用例） |
| **0.4.6** | 2026-10-07 | `^0.1.7 \| 0.2.0-rc.2 \| ^0.2.0` | **0.2.0-rc.2** | 合版（含未发版的 0.4.5，21 卡 + 1 热修，UX 巡检 R2 + 用户实测驱动）：**稳定性加固**（RPC 韧性层——20s 超时/挂起「连接慢」提示条/落地页空态 + 富文本在途窗「假同步绿点」根修为锁编辑+「正文加载中」）+ **治理入口上顶栏**（「建议」按钮带实时计数徽标 + 约定体检直达 + 使用说明首屏「核心概念 30 秒」）+ **@ 引用笔记直达输入框**（候选「笔记」分组，标题搜索正文内联注入）+ **约定体检**（LLM 两两检测注入中约定的冲突/被取代对，敏感打码，只提名不执行）+ **详情页一键导出 MD** + **会话头部 📎 注入清单徽标**（点开明细浮层）+ **调度专题**（周期任务编辑误触发根修 declaredAt 重锚 + 专属会话支持选模型）+ **分组分页**（置顶/文件夹/未入夹/主题四组各自「加载更多（还有 N 条）」，全局窗口切片与滚动加载死锁退役）+ **kind 过滤滞后一拍根修**（filtersRef 序位缺陷，显式传参）+ **派发完成不再自动标 resolved**（回执经空闲转换闭环，resolved 纯人工兜底）+ 文案通俗化与一致性 19 项 + 建议器断点 6 项 + check 节注册自动发现（消批次共享锁）；check 882→1007 · e2e 231（31 用例） |
| **0.4.4** | 2026-10-06 | `^0.1.7 \| 0.2.0-rc.2 \| ^0.2.0` | **0.2.0-rc.2** | 八卡（用户活机提案驱动）：**派发体系重构**（派发回执笔记化——「执行记录 · 标题」kind=log 伴生笔记归专用夹、📤/📥/✅ 三表归一、双端可点跳转 + 休眠会话「下次活动送达」零唤醒 + 周期定时专属会话首轮创建复用）+ **目录段补充行整体移除**（挂载行=目录段唯一内容源）+ **文件夹治理**（文件夹展开=sys 显式入口直翻记忆档案 + hidden 隐藏属性纯 UI 遮罩（显隐开关/右键隐藏/跳转常显）+ 自动沉淀夹 sys 默认隐身（工作日志/记忆档案/执行记录，机器档与显示隐藏双通道放行））+ AI 整理可选追加指令弹卡（无指令路径 prompt 逐字节等价）+ 重开面板正文空白修复（富文本非受控 DOM 重建洞，双闸）；check 824→882 · e2e 141（22 用例） |
| **0.4.3** | 2026-10-05 | `^0.1.7 \| 0.2.0-rc.2 \| ^0.2.0` | **0.2.0-rc.2** | 合版（含未发版的 0.4.1/0.4.2 及主批次 14 卡 + 验收修复 12 卡）：**笔记网络内核**（图内核/RootNote 托管节/onNoteChanged 事件总线/per-note 串行链/kind=sys）+ **注入管线三层架构**（载荷=注入索引 §1 挂载行「何时查我」人可编辑 / 机器存储=telemetry.json 四纪律 / 呈现=目录段价值信号行）+ 目录与资料桶合并单一目录段（挂载行=增强态，缺省关）+ whenToUse LLM 预填挂载弹框（三入口 modal-first，8s 回退标题）+ **日志与普通笔记同权**（可见/可搜/可编辑/显式可目录，唯注入硬关；「文件视图」与 overlay 特化拆除，展开卡顿 64×→1×）+ sys 机器笔记缺省降噪（面板「机器」档翻记忆档案，档案归位真实文件夹）+ useCount 收编 note-stats facet 单一事实源（note_get 热路径零 .md 重写）+ 效用账本三层（遥测/信号行/记忆档案明细）+ 浏览器 e2e 套件（17 用例 90 断言）；check 736→824 |
| **0.3.3** | 2026-10-04 | `^0.1.7 \| 0.2.0-rc.2 \| ^0.2.0` | **0.2.0-rc.2** | 工作记忆 r3 车道模型（约定/记忆并行通道，启用不再做重叠冲突确认）+ 注入管理面板（全库注入三态总览 + 单行直改 + 多选批量）+ 设置卡交互反馈（✕ 常驻关闭 + dirty 保存/还原 + 关闭兜底 flush）+ 内部模块化重构（client 46 片 / app 40 片 / host 双清单 45 片次，双包同源组装器逐字节等价 + 发布面零 BOM 断言）+ `check --only` 分节回归；peer 声明不变 |
| 0.3.2 | 2026-10-03 | `^0.1.7 \| 0.2.0-rc.2 \| ^0.2.0` | 0.2.0-rc.2 | 纯 README 补发（0.3.1 发版 README 未同步事故补救：补齐版本历史/Token 统计/嵌套文件夹等特性描述），零代码变更 |
| 0.3.1 | 2026-10-03 | `^0.1.7 \| 0.2.0-rc.2 \| ^0.2.0` | 0.2.0-rc.2 | 工作记忆 v0（kind=log 工作日志沉淀 + memory-guide 引导 + 日志卫生）+ 快照版本历史 + Token 消耗统计 + 虚拟文件夹嵌套（maxFolderDepth/递归子树/级联删除）+ 回收站批量与多选删除 + 列表韧性；npm 页 README 停留 0.3.0 清单（0.3.2 已补救） |
| 0.3.0 | 2026-10-02 | `^0.1.7 \| 0.2.0-rc.2 \| ^0.2.0` | 0.2.0-rc.2 | 大版本：编辑器双模式（源码⇄富文本）+ 图片支持 + ✨AI 整理 + 显式归档（预览/撤销）+ 敏感脱敏 + 注入增强（时效/预算/预览器）+ 回收站 + 使用遥测 + 双链/反向链接 + 单文件导出 + 整理建议器 + 筛选中心（约 20 项，详见功能清单）；peer 声明维持不变（上界 `^0.2.0` 保守不放开 0.3.x——未验证） |
| 0.2.4 | 2026-09-30 | `^0.1.7 \| 0.2.0-rc.2 \| ^0.2.0` | 0.2.0-rc.2 | 兼容 DSH 0.2.0：声明显式覆盖 0.2.0-rc.2 预发布（semver 预发布不命中宽区间，须枚举）；改名竞态防正文丢失；已在本机 0.2.0-rc.2 实测加载 |
| 0.2.3 | 2026-09-30 | `>=0.1.7 <0.2.0-0` | 0.1.7 | npm 页面 README 与仓库根同步（sync-pkg-readme + docs 入白名单） |
| 0.2.2 | 2026-09-30 | `>=0.1.7 <0.2.0-0` | 0.1.7 | 声明范围校正：下限收紧到实测基线 0.1.7（0.1.5~0.1.6 派发列表超时实测不可用，0.2.1 仍误声明旧范围）|
| 0.2.1 | 2026-09-30 | `>=0.1.5-rc.1 <0.2.0-0` | 0.1.7 | 上下文注入双角色（约定/资料）/ 注入范围移除工作区维度（默认所有会话）/ 入口按钮与配色 v2 打磨 |
| 0.2.0 | 2026-09-29 | `>=0.1.5-rc.1 <0.2.0-0` | 0.1.7 | 虚拟文件夹 / UI v2 / 目录索引注入 / 导入导出 / `/dsh-notes-app` / 0.1.7 派发性能修复 |
| 0.1.2 | 2026-09-25 | `>=0.1.5-rc.1 <0.2.0-0` | 0.1.5~0.1.6 | 基础面板：CRUD / 快速记录 / 派发 / 约定注入 / 搜索 |
| 0.1.0 | 2026-09-23 | `>=0.1.5-rc.1 <0.2.0-0` | 0.1.5-rc | 首个 npm 发布 |

- **建议**：始终使用最新插件版 + 表中「实测基线」及以上的 DSH；低于实测基线时不保证 RPC 面完整（如 <0.1.7 有派发列表超时问题，0.2.0 已带缓解但行为以 0.1.7 为准）。
- **semver 预发布提示**：`0.2.0-rc.2` 这类预发布版本**不命中** `>=0.1.7 <0.3.0-0` 这类宽区间（semver 规则），声明里须显式枚举预发布分支——0.2.4 起已按此声明。
- **0.2.1-rc.2 / 0.2.1-rc.3 / 0.2.1-rc.5 适配确认**（三轮实测：RPC / 面板 slot / 定时唤醒 agents.resume / agent-status 事件 / 会话枚举 / 休眠唤醒回执全链全通；peer 声明显式枚举覆盖三个 rc）。rc.5 上曾观察到一次「定时派发执行成功但回执不闭合」，重启后连续两次复测均正常闭合（27.9s / 5.7s），已内置 `_dispatch-diag.log` 诊断探针供今后定位。
- DSH 发生大版本变更（`0.x` 次版本跃迁）时，本表会在插件对应适配版发布后更新；0.6.11 已实测至 `0.3.0-rc.4`，`0.4.x` 仍属未验证范围，后续解除以新插件版本发布为准。

### 宿主能力依赖（功能 × 宿主版本 × 缺席行为）

上面是版本级发版史；本表换一个维度——按功能列出对宿主能力的依赖，以及能力缺席时的实际行为。版本号均经宿主 npm 发布包代码实证钉验，非凭印象：

| 功能 | 需要宿主版本 / 能力 | 缺席时行为 |
| --- | --- | --- |
| 派发会话列表（会话元数据缓存 + `titlesPending` 轮询） | DSH ≥ 0.1.7 | 列表慢/超时（0.1.5~0.1.6 实测不可用）；插件 0.2.0 起自带缓存+轮询缓解，行为仍以 0.1.7 为准 |
| 定时调度唤醒休眠目标 | 宿主提供 `agents.resume`（实证 dsh-agent 包 0.1.5-rc.1 起存在，声明区间全覆盖） | 运行时逐点探测：缺席时调度链记 `lastError`（「宿主不支持 agents.resume」），不静默排队、不崩页面；手动派发不受影响 |
| 笔记面板与会话头部入口 | 宿主 slots 服务 + 内建槽位 `shell.overlay` / `conversation.session.header.actions`（实证 0.1.5-rc.1 起存在） | slots 服务缺席时 client 记 `console.error` 并整体跳过挂载——入口按钮与面板不出现，宿主页面其余部分不受影响 |
| 工作记忆 / 注入 / 检索 / 语义检索 / 机密区间 | 无额外宿主依赖（插件侧闭环；语义嵌入在插件自己的 host 进程代码内完成，正文不出机器） | —（不依赖声明区间之外的宿主能力，无缺席情形） |

**总原则**：宿主能力缺席时按能力降级、不崩页面——能运行时探测的逐点探测降级（如上两行的能力探测与守卫），不能探测的交给 `peerDependencies` 在 npm 安装期拦截。

## 解决什么问题

Agent 会话里的结论是「一次性」的：一个方案为什么这么选、项目有哪些硬约定、下午冒出来的待办，全都散落在对话流里；上下文一压缩、会话一关，这些知识就没了。下一个会话的 agent 不知道上周定过什么，用户也得反复复述约定。

dsh-notes 把这件事变成可积累的本地资产：

| 问题 | 解法 |
| --- | --- |
| 结论聊完就丢 | 面板内 `Enter` 即存为本地 Markdown（`~/.dsh/notes`），选区文字一键摘录，永不出本机 |
| 笔记越记越乱 | LLM 异步识别主题并回填标题/分类，`kind`（笔记/决策/待办/链接/引用）与 `status`（进行中/置顶/已解决/已取代）两个正交维度 + 虚拟文件夹归档 |
| agent 不知道约定与资料 | 详情区「⚡ 关闭 / 约定 / 资料」三态分段控件：约定=须遵守的行为规则、资料=事实性补充信息（agent 按需取用），笔记内容按角色分桶注入 Agent 系统提示（`order 130`），范围默认注入所有会话，可限定指定会话 |
| agent 不知道库里有什么 | 目录段（并入 `order 130` 单一注入段）：挂载行（`- [[id]] 何时查我：…`）是唯一内容源——显式挂载才进段，附规划轻推自动进系统提示；相关条目 `note_get` 拉全文、`note_search` 检索更多（0.4.4-E 起不再平铺全库清单） |
| 待办没人执行 | 一键把待办派发给任意**活跃**会话（`Agent.send` 注入「召回上下文 + 具体要求」并唤醒对方开始工作），派发历史可标记完成 |
| 事后找不到 | 面板即时搜索 + 全文兜底并集检索、`note_search` 工具按 tag/topic/kind 过滤、归档按会话或标签合并、软删除可恢复 |

## 设计哲学：笔记网络

dsh-notes 不只是「一个带面板的笔记插件」——整个产品是**一张不断生长的笔记引用网络**：节点 = 笔记（记忆 / 资料 / 日志 / 档案 / 索引 / 待办…），边 = 引用。功能千变万化，载体永远是网络上的一个节点；治理界面皆节点，高频写皆根文件。每加一个新特性，先用裁决问句过一遍：**它的节点是什么？它的边是什么？**（先有节点，再有边）

网络里的四类边：

| 边 | 形态 | 语义 |
| --- | --- | --- |
| 双链 | 正文 `[[id]]` | 证据（日志 → 记忆）/ 关联 |
| 软链 | front-matter 字段（`schedule.runLog`、`refNote`） | 关联（伴生笔记指向宿主） |
| 索引挂载 | 注入索引 §1 行 `- [[id]] 何时查我：…` | 挂载（索引 → 资料，召回主通道） |
| 派发挂载 | `dispatches[].sessionId` | 召回（任务 → 资料 = 确定性分发） |

**根索引模式**：机器产物不建新面板——数据集中在链接的伴生笔记（RootNote 托管节框架：锚点节 / 行格式 / 幂等 / 裁尾；机器只做节内行级操作，节外零触碰）。实例：定时派发执行记录、记忆档案、注入索引。召回指标是用户裁决的例外通道（0.4.3 验收修复⑤）：遥测属高频机器计数，迁出笔记正文到 `notes/telemetry.json` 机器存储层（内存增量 + 2s 防抖原子落盘 + 容量三闸，单写者 = host 进程），存量「召回遥测（自动）」笔记降级为日评估顺带刷新的人读镜像（热路径零笔记写入），指标汇总经 `notes-recall-stats` RPC 输出到面板。呈现层（0.4.3 验收修复⑥）：注入装配在目录段尾部追加价值信号行（`（本周引用：id×次数｜零引用候选：id｜截至 HH:MM）`——账本快照内存现算、与目录行同版本原子快照、只提存活目录行 id、无快照静默省略、≤200 字符），注入管理面板挂载区出紧凑统计行（挂载 N｜本周引用 Top｜零引用 M，点开见全量分通道统计）——信号行只服务注入呈现，正确性/清理裁决必须走 `notes-recall-stats` 全量或人工（用途分级红线）。原正文零触碰——约定正文是派发载荷，历史一律写进伴生笔记。

**记忆治理两层**（召回保证性分级）：`inject` 全文注入 = 强保证；任务挂载（索引 §1 一行 whenToUse）= 中保证 · 主力通道。资料默认不注入——挂载是显式动作。（原弱保证层「索引目录全库平铺」已于 0.4.4-E 整体移除——全库平铺与「资料=显式挂载」模型冲突。）

**红线**：约定桶全文注入不动；资料默认不注入（任务挂载显式开通）；档案/指标类根笔记永不注入（防套娃）；工作日志与普通笔记同权（可见/可搜索/可编辑），唯注入硬关——inject 永不可开启（UI 不提供开关 + host 强制纠正双保险）。

## 安装

> 宿主要求：Node ≥ 22；DSH ≥ `0.1.5-rc.1`（已通过 `peerDependencies` 声明，含预发布分支的版本范围见 package.json）

```sh
dsh plugin --profile web add dsh-notes-plugin
```

重启 DSH 后生效：会话头部出现「**智能笔记**」按钮（✎，带计数徽标），点击打开/关闭面板；桌面角落另有可拖拽的悬浮气泡入口。

> 体积与零审批安装（vendor 化主线）：语义检索的嵌入运行时以 **vendor 工件** 随包分发——`@huggingface/transformers` web 构建 + `onnxruntime-web` 纯 wasm + `onnxruntime-common` ESM，共 **32 工件 / 13,036,445 字节**；`vendor/manifest.json` 逐文件登记来源包版本、resolved/integrity 与 **SHA-256**（来源 = 仓库根 `package.json` 的构建期 devDependencies，经 `package-lock.json` 锁定：transformers@3.8.1 / onnxruntime-web@1.22.0-dev.20250409-89f8206ba4 / onnxruntime-common 同版；更新方式 = 改根 devDependencies → `npm install --package-lock-only` → `node scripts/vendor-embedder.cjs` 重新同步并复核哈希，`node scripts/build-dist.cjs` 会连带断言完整性）。发布包**零 npm 运行时依赖**（dependencies 为空、无 overrides、无桩包）：全新消费者根 `pnpm add` 实测**零构建脚本审批**（零 pendingBuilds/零 ignored-builds，不写 pnpm-workspace.yaml、不传任何审批参数），依赖树零 `.node`/零 `@img`/零 onnxruntime-node/sharp，并从实际安装目录跑通真实 embedding——由 `scripts/smoke-install-consumer.mjs` 全程硬断言。宿主 peers（react / @deepseek-ai/dsh）按 `peerDependenciesMeta.optional` 声明：DSH 宿主恒自备两者，独立消费者安装也不会被包管理器把宿主原生栈拖进来。实测对比（smoke-install-consumer.mjs，pnpm 12.4.2 / Node 24）：vendor 新包体 tarball **4.8MB**（解包 16.7MB，其中 vendor 13.0MB）+ 安装树 **15.9MB（仅插件自身，exit 0）**；npm 已发布版本（截至 0.6.9，registry 解包 3.6MB/14 文件）为依赖面形态——`pnpm add dsh-notes-plugin@0.6.9` 被 **ERR_PNPM_IGNORED_BUILDS** 构建脚本审批阻断（onnxruntime-node/sharp/protobufjs），安装树实测 **1127.7MB**、含 onnxruntime-node/sharp/@img 与 23 个 `.node` 二进制。隐私边界不变：向量模型本体（bge-small-zh-v1.5，约 23MB）**不进 npm 包**——首次启用语义检索时经镜像链（hf-mirror → huggingface.co）按需下载到 `~/.dsh/notes/models/`，推理全程本地（纯 wasm、零原生模块加载），正文不出机器；敏感笔记与 kind=sys 机器笔记永不进索引。

## 升级 / 卸载

```sh
dsh plugin --profile web add dsh-notes-plugin@latest   # 升级（重启 DSH）
dsh plugin --profile web remove dsh-notes-plugin       # 卸载（不删数据）
```

## 功能清单

- **快速记录**：顶栏 `＋` 图标（或 `Alt+N`）展开输入框，`Enter` 即存、`Shift+Enter` 换行；LLM 异步识别主题并回填标题，不阻塞交互
- **选区记录**：选中页面任意文字浮出「快速记录」按钮，一键存为 `quote` 类型笔记（也可在同一浮层写「备注」，由 LLM 提取标签/类型/注入意图）
- **同会话合并**：10 分钟窗口内的连续速记按时间戳自动合并成一条，避免碎片化
- **类型与状态**：`kind` = 笔记 / 决策 / 待办 / 链接 / 引用；`status` = 进行中 / 置顶 / 已解决 / 已取代（置顶单独分组，已解决降透明度）
- **虚拟文件夹（支持嵌套）**：侧栏笔记树按「📌 置顶 / 📁 文件夹树 / 未分类笔记」组织；文件夹可嵌套（右键「新建子文件夹」或拖拽换父，深度上限 `maxFolderDepth` 默认 3 层、可调/0 不限，cycle 自动拒绝）；文件夹视图与计数按**递归子树**口径（点父文件夹可见全部子孙内容）；删除文件夹=连子删除（confirm 明示「N 个子文件夹 + M 条笔记移入回收站（可恢复）；文件夹结构不可恢复」，恢复的笔记原文件夹已不存在时自动落未分类）；右键可重命名 / 上移下移（同级内换位）/ 移回根级；清单持久化在 `folders.json`（`parent` 字段，存量零迁移），选中态存 `localStorage`
- **快照版本历史**：每次保存前自动快照到 `.history/<id>/`（分层保留：1 小时内每版 / 当天每小时 / 7 天内每天，单笔记 20 版上限 + 全局 50MB LRU）；详情区「历史」面板列出版本（时间/字节数）、点开只读预览、一键恢复——恢复前自动为当前版本落快照，**恢复本身可撤销**（再退回去即可）
- **面板 UI v2**：两栏布局——左侧笔记树（置顶 / 文件夹 / 未分类主题分组，「主题过滤」跨文件夹全局生效），右侧通栏编辑器（标题 + 主题/标签/类型/状态 meta chips 直改）；SVG 图标库 + DSH 设计 token 配色，明暗主题自适应；快速记录卡片 v2（选区预览 + 复制/记录/取消，复制成功即关卡片）
- **中英文双语界面**：设置卡「语言」项切换 中文 / English（localStorage 持久化，默认中文，切换即全量重渲染）；运行时扁平字典 `src/i18n/zh.js` + `en.js`（双端共源）+ `t(key, {name})` 插值，缺 key 回退中文原文、永不裸 key；check 常驻 i18n 守卫（zh/en key 集一致 + 重复 key 防线 + 字典↔代码引用双向覆盖 + 产物字典抽查），报告尾部输出「未覆盖清单」提示内联中文残留（只提示不阻塞）；host 端 RPC 报错文案本期保持中文
- **上下文注入（双角色）**：详情区「⚡ 关闭 / 约定 / 资料」三态分段控件（独立字段 `inject` + `injectRole`，不依赖标签）——约定=须遵守的行为规则（每回合注入「用户约定」桶），资料=事实性补充信息（「参考资料」桶，与当前任务相关时按需取用）；范围浮层多选——默认注入所有会话，勾选具体会话则仅限这些会话（会话按工作区分组、显示会话名，自动排除子 agent 与已归档会话）
- **目录段（0.4.3 起与资料桶合并为单一目录段；0.4.4-E 起唯挂载行源）**：整篇注入之外的轻量清单 = 挂载行（注入索引 §1 的 `- [[id]] 何时查我：…`）——资料 = 显式挂载，未挂载笔记不再平铺进段（0.4.4-E 移除「目录段补充未挂载条目」：全库平铺与显式挂载模型冲突，`catalogEnabled` 总开关/预览徽标/catalog 遥测埋点一并退役，存量 settings.json 残留键为惰性死键不迁移；`recall` 字段随之失去消费方，保留 dormant 读写兼容）；挂载行随约定注入同段进系统提示（`order 130`，原 `order 131` 独立块已撤销）并附规划轻推 + 挂载 `note_get` 引导；注入预算压缩时挂载行内部从最旧整条省略；尾部附日志计数提示行与价值信号行（0.4.3 验收修复⑥：`（本周引用：id×次数｜零引用候选：id｜截至 HH:MM）`，账本快照内存现算、与目录行同版本原子快照，无快照静默省略）
- **注入管理面板**：设置卡片「注入管理 → 管理…」——全库注入三态总览（约定 N / 资料 M / 未注入 K 统计 chips 点击即过滤 + 250ms 防抖搜索）；行内三态 segmented 直改（语义与详情区三态分段控件完全一致；0.4.3 验收修复⑪起单行切「资料」档先弹 whenToUse 编辑框——LLM 草稿预填、确认才落索引行并把笔记翻为资料档、取消零副作用，详情页三态同此链路）；多选批量「设为约定 / 设为资料 / 关闭注入」（confirm 确认，单条失败计数不中断；批量「设为资料」维持静默落缺省挂载行 whenToUse=标题）；注入中在前（约定 > 资料），组内按更新时间降序；日志注入硬关（行内不渲染注入开关、静态标注「日志不参与注入」，批量不可选；host injectForcedOff 强制纠正双保险），敏感笔记行内提示注入自动脱敏，曾注入徽章展示粘性标记；挂载区统计行（0.4.3 验收修复⑥：挂载 N｜本周引用 Top｜零引用 M，复用 `notes-recall-stats` 账本快照，点开见全量分通道召回率，无快照静默省略）
- **设置卡交互反馈**：标题栏 ✕ 常驻关闭 + dirty 态「保存」（显式确认：全部数值字段先校验，串行落盘「控件值 ≠ 已落盘」的键）/「还原」（回滚到打开时快照）；✕/Esc/点遮罩关闭时有未落盘改动自动兜底 flush 并 toast 确认；原有选择即存 / 失焦即存的自动保存不变
- **任务派发**：待办一键派发到活跃会话或新建会话，可补充具体要求；派发记录（会话名/要求/时间/是否完成）落在笔记的 `dispatches` 字段里，正文不被污染；目标会话系统提示持续注入该待办直到标记完成；DSH 0.1.7 适配——活跃会话列表走会话元数据缓存（未命中先返回占位 + `titlesPending`，前端 1.5s 轮询补齐），加载从 128s 降到 0.2s
- **定时派发（约定即调度）**：`contractType: dispatch-schedule` 约定笔记 + front-matter `schedule` 结构化声明（`{at|every, target, action, enabled, anchor?, dow?}`，禁自然语言解析）——host 常驻 30s cron tick（`unref` 不挂进程、重载防双跑、启动补评估），到期复用派发全链路自动派发（派发卡来源标注「定时调度 @标题」，回执走既有链路自动闭环）；状态三层 = front-matter `schedule.lastFiredAt/lastRun/lastError`（机器读写）+ 既有 `dispatches` 历史数组；**执行记录伴生笔记（runLog 软链，0.4.4-A 三表归一）**：派发成功即懒创建「执行记录 · @标题」笔记（kind=log 工作日志型——注入硬关、可见可搜可编辑照常，folder=「执行记录」专用夹），约定 front-matter `schedule.runLog` 存其 id 软链（非调度派发源笔记存顶层 `runLog`；手动派发 📤 / 回执 📥 / 人工闭环 ✅ 行级同篇追加）、详情计划块与 meta 派发历史行出「执行记录 ↗」跳转——约定正文一字不动（正文=派发载荷，历史追加会污染下次派发上下文），条目倒序 ≤50 裁尾、同 msgId 幂等去重，删除约定不级联删执行记录（留档）；幂等生命线 = `lastFiredAt` 先落盘再派发，单次 `at` 停机错过启动补发一次、轮询错过对齐下周期不追赶；锚定时刻（周期模式可选 `anchor: 'HH:MM'` 本地时刻 + 每周 `dow: 0-6`）：首触 = 下一个本地锚定时刻，触发序列钉死该时刻不随创建/触发时刻漂移，无 `anchor` 的存量声明保持纯间隔语义（零迁移）；写入红线：`at` 必须未来 / 轮询间隔 ≥5min / `anchor` 严格 HH:MM 且需整天周期 / `dow` 0-6 且仅每周 / 目标会话存活 / `runLog` 须为存在的笔记 id 或空 / 未知字段拒绝
- **检索**：面板搜索框（本地即时过滤 + 250ms 防抖全文兜底，取并集）、筛选中心（「筛选(N)」按钮 + 分组 popover——状态组 置顶/已注入/曾注入/敏感 与类型组五 kind 均多选，组内 OR 跨组 AND，激活条件 chips 可单独移除，曾注入按 slim 字段 feature-detect；排序独立控件 时间/引用/相关度，条件与排序持久化记忆）、`note_search` 工具
- **语义检索（0.5.0，缺省关闭零成本）**：设置卡「检索与注入」组尾开启总开关即启用——嵌入 / 索引 / 查询全在 **host 进程**闭环（嵌入运行时以 vendor 工件随包分发，发布包零 npm 运行时依赖、pnpm 安装零构建脚本审批，详见「安装」节体积与零审批说明；浏览器纯消费端，正文不出机器）；向量模型 bge-small-zh（约 23MB）**不进 npm 包**，首次启用由 host 经镜像链（hf-mirror → huggingface.co）按需下载到 `~/.dsh/notes/models/`（可删，下次启用重新下载）；**保存即嵌入**（2s 防抖微批，保存→可搜 <5s），「构建索引」按钮 = 后台异步全库重建（RPC 立即返回 + 状态行轮询进度 + 真失败 sticky 报错条）；检索 = 文本 + 语义双通道 RRF(k=60) 融合排序（面板搜索 / 全窗口页 / `note_search` 同一链路），词面零重叠也能按语义召回；结果行带**摘要 + 命中高亮**，纯语义命中挂「语义」徽标，`note_search` 同步透出摘要；敏感笔记与 kind=sys 机器笔记永不入索引；模型未就绪 / 无索引时静默回落纯文本检索（不报错不阻塞）
- **键盘流**：`Ctrl+K` 搜索（框内 `↓` 直达列表首条命中，保留过滤上下文）、`Alt+N` 新建（`Ctrl+N` 是浏览器保留键「新建窗口」已弃用）、`j/k`/`↑↓` 移动焦点行（可见高亮）、`Enter` 打开、`Esc` 分层（关浮层 → 清搜索并还焦列表 → 关面板）；输入框内不抢键；浮动面板与全窗口页（`/dsh-notes-app`）同款
- **归档整理（显式）**：标题栏「归档」先 dry-run 预览（`notes-archive-preview`，含引导气泡），勾选速记组后才合并（`notes-archive` 白名单组，host 先全量校验再动手；toast 可撤销一次 `notes-archive-undo`）；手动笔记已摘出自动分组（防误并），用列表「选择」多选合并；原笔记软删除（`.bak` 备份）可恢复
- **整理建议器**：设置卡片「整理建议」——`notes-suggest` dry-run 零写入提名六类候选：速记归档组 / 过期未引用（kind=note/link 且超 `staleDays` 且从未被 `note_get` 命中）/ 孤儿笔记（无 `[[双链]]` 出链与反向链接、未注入、零引用的普通笔记）/ 日志卫生（工作记忆 v0：超 7 天周聚合 + 超 90 天月聚合提名）/ 零引用挂载（0.4.5-C 遥测驱动：注入索引 §1 挂载笔记近 14 天五通道——注入/派发挂载/检索/取用/目录——零事件，新建未满窗口期豁免；动作=摘除挂载（不删笔记）或改文案）/ 高频取用未挂载（0.4.5-C：近 14 天检索+取用 ≥3 次且未挂载的进行中 note/link，豁免面同孤儿；动作=挂载，LLM 预填文案）；只提名不执行——直达归档预览 / 批量软删（无 confirm，toast 可撤销）/ 孤儿仅展示逐条跳转 / 日志卫生仅展开明细 / 遥测两段复用既有通道（摘除=关注入联动摘行，挂载=MountModal）且遥测缺失时静默为空
- **工作记忆 v0（工作日志沉淀，r3 车道模型）**：设置卡片「工作记忆」区「启用沉淀引导」——创建一条预填约定笔记（`inject=true`、`contractType: memory-guide` 契约身份标记（`tag memory-guide` 兼容发现键）、作用域三档可选），引导 Agent 在任务收尾或你说「记一下今天的工作」时把会话结论写为 `kind=log` 工作日志（模板四节：做了什么/改动/遗留与后续/相关笔记双链）；车道模型：工作记忆是独立于笔记约定的并行通道——约定管你怎么记（给人看）、记忆管 Agent 自己沉淀什么（自用召回），可同时对同一事件生效，无重叠检查/冲突确认；引导激活期产生的日志 front-matter 自动落 `origin: memory-guide` 溯源；日志与普通笔记同权（0.4.3⑦ 起：默认列表/搜索可见、可打开编辑保存），`inject` 硬关闭（面板不提供开关 + host 强制纠正），永不被过期/孤儿清理提名；超窗旧日志由整理建议器「日志卫生」段按 工作区×周/月 提名聚合（只提名不执行，窗口在设置卡片可调）；停用 = 关闭该约定注入（规格 `design/agent-memory-v0.md`）
- **编辑器双模式（源码 ⇄ 富文本）**：meta 行两段开关或 `Ctrl+/` 切换——富文本为受限 WYSIWYG（白名单：h1-h3 / 列表 / 引用 / 围栏代码块 / 粗斜体 / 行内码 / 链接（仅 http/https）/ 图片 / 双链，render ⇄ serialize 双向 round-trip 无损，900ms 防抖回写源码）；富文本工具栏（加粗/斜体/链接/图片）+ 粘贴 HTML 白名单清洗（h4-6 降段落、script/style 丢弃）；含白名单外语法时富文本入口置灰 + 横幅给出原因，删净即恢复
- **富文本门禁放宽**：行内 HTML（`<b>`/`<i>` 等）字面渲染、GFM 表格只读渲染（`contenteditable=false` 原子岛屿，序列化逐字回吐）——不再整篇降级，仅多行 HTML 块 / 嵌套引用等歧义结构才禁用富文本
- **✨ 整理（AI 按模板重写）**：编辑器 meta 行「整理」按钮——当前草稿经 `notes-ai-organize`（`notes-quick-instruct` 同款 LLM 通道）按 `kind` 模板结构化重写（决策→背景/结论/理由，待办→checkbox，链接→链接/说明，引用→引用块/出处，机器/运维信息→环境/机器清单/账号/门户）；替换后走自动保存，toast 可撤销一次；正文超 12000 字报错引导分段
- **kind 模板骨架**：新建笔记按类型预填骨架（同上模板；`note` 为自由格式空正文）——面板新建 modal 可选类型，全窗口页随筛选中心类型组（恰选 1 个时按该类型预填）
- **图片支持**：正文 `![](assets/xxx)` 相对路径引用（`assets/` 目录落盘），粘贴 / 拖拽 / 工具栏按钮三入口上传（`notes-asset-upload`：mime 白名单 png/jpeg/gif/webp、≤5MB；`GET /dsh-notes/asset` 供 `<img>` 加载，防路径穿越）；超过 1MB 的 PNG/JPEG 上传前在前端 canvas 降质转 JPEG（长边 ≤2560px、质量阶梯 0.85→0.45、透明底刷白；GIF/WebP 不动以保动画/透明），上传弹窗显示「已压缩 原 → 现」；归档备份与导入导出连带资产
- **资产清理**：设置卡片「资产清理」——`notes-assets-prune` 扫描 `assets/` 中未被任何笔记正文引用的孤儿文件（已删除笔记的引用仍计入保护，宁留勿删），dry-run 预览勾选后才删除；发布版静态包走真删除，开发版为清空占位（0 字节墓碑）
- **回收站**：侧栏底部「回收站」（面板与全窗口页同入口）——列出软删除的笔记（`notes-list` 参数化 `includeDeleted`），支持**全选/多选 + 批量恢复 / 批量彻底删除**（confirm 明示「不可恢复（含历史版本）」，执行中防重入）；点标题行内**只读预览正文**（Markdown 渲染、零注入面）；逐条「恢复」（`notes-restore`）或「彻底删除」（`notes-purge`，confirm 双确认「彻底删除不可恢复」）；彻底删除仅限已软删除笔记（host 安全闸），`.md` 与归档备份 `.md.bak` 及 `.history/<id>` 快照历史一并移除——发布版静态包走真删除，开发版为清空占位（0 字节墓碑，全链路视作不存在）
- **多选批量操作**：列表「选择」进入多选态，底部操作条「已选 N 条 | 合并 | 删除 | 取消」——合并走归档预览、删除为软删除进回收站（无 confirm，toast 可撤销；确认强度 = 不可恢复性：软删轻确认、彻底删除保留双确认），0 条勾选时按钮禁用
- **敏感笔记脱敏**：编辑器 meta 行 🔒 toggle（`sensitive=true`）——注入系统提示时正文按行打码（键名与结构保留、值遮蔽为 `******（敏感，note_get <id> 获取）`，agent 须 `note_get` 取原文）；命中密码/密钥模式自动识别——速记直接落 `sensitive=true`，手动创建回传 `sensitiveSuggested` 建议（不强制）
- **机密区间（0.6.0 文档安全）**：正文 ```secret 围栏 = 机密标记语法（选区一键包 fence / `Ctrl+Shift+S` 三入口），编辑器双模遮蔽——富文本模糊岛 + 源码模式不透明遮蔽块（点击揭示约 10 秒自动回蔽、揭示态可「取消机密」且可编辑，遮蔽纯渲染层 `textarea.value` 永存真原文，面板与全窗口页同构）；十面消费管线（注入 / note_get / 检索 / 摘要 / 向量索引 / AI 整理 / 导出 / 派发载荷 / 体检 / 选区）统一占位或剥除；`note_get` 缺省打码，agent 须先用 `ask_user_question` 征得用户同意再带 `reveal:true` 取回明文（每次 reveal 记进程审计日志——纪律门禁非密码学边界）；导出（全量/单文件）缺省打码、勾选「包含机密明文」才明文，派发正文随消息打码；**保存时自动检测**疑似凭据（密码/密钥/令牌及 AWS·OpenAI·GitHub 裸凭据，模式库与打码同一套规则）——编辑器顶部冒泡「检测到 N 处疑似凭据（第 X、Y 行）」，一键标记成机密区 / 忽略（只建议不强制，绝不自动改写正文；忽略仅本篇本次静默）；设置卡「数据与存储」组开关（缺省开，关闭仅停止冒泡建议——已标记机密的打码/避让/取回门禁恒在）。已知取舍：✨AI 整理会用重写正文替换编辑器内容，含机密区的笔记整理后机密块在产出中消失（整理 prompt 已剥除机密 + 省略行在场，历史快照可回滚恢复）
- **注入增强**：注入体积预算（`injectBudgetChars` 字符预算，超限截断并标注）+ 设置卡片「注入预览」（`notes-inject-preview` 实时渲染注入产物 + 脱敏/截断统计，三档视角：缺省全局 / 工作区并集 / 单会话过滤）+ `injectEver` 曾注入粘性标记（只升不降，驱动筛选中心「曾注入」与列表行徽章）。时效阈值 `staleDays`（缺省 90 天，0=关闭）自 0.4.4-E 起不再做注入标注（目录行 ⚠ 尾注随「目录补充行」一并移除），仅驱动整理建议器的「过期未引用」候选提名
- **双链与反向链接**：正文 `[[id或标题]]` 互链（id 精确优先、标题全库精确匹配，解析不到按纯文本）——列表行尾双链标记、富文本内点击跳转目标笔记、详情区「反向链接」面板列出全库指向当前笔记的其他条目（全库惰性索引，未热时提示「索引中…」）
- **导入 / 导出**：设置卡片「数据」区入口——全库目录快照（含 `folders.json`，不打包不压缩，目录即格式；`.history` 版本历史默认不含，RPC `notes-export` 传 `includeHistory: true` 连带）；「导出单文件…」按范围（全部/文件夹/标签）把笔记拼接为单个自包含 Markdown（每篇 = 标题 + 元信息块 + 正文，可选目录页，图片 base64 内联，可直接分享；单文件超 20MB 告警但仍照常导出）；导入两步式：先预览（新增/相同/不同分类 + 文件夹合并统计）再执行，默认跳过内容不同的冲突、勾选后才覆盖；执行前自动备份（含 `.history`），只增改不删；导入合并 `.history` 仅对新增笔记连带，同 id 冲突跳过历史合并
- **Token 消耗统计**：设置卡片「用量」区——LLM 通道真实 usage 元数据计量（StreamChunk `usage` 字段，无元数据时按字符估算并标注「约」），当月用量 / 全量累计 / `usageBudgetMonthly` 月度预算提醒（接近与超限分档 toast）；统计落 `usage.json`，RPC `notes-usage-get`
- **Apple Notes 质感**：0 圆角列表项、纯背景选中、hover 才显操作、自动保存（底部提示「已自动保存 HH:MM」）、暗色模式适配
- **半独立应用**：浏览器直接访问 `/dsh-notes-app`（与 DSH Web 同源——把 DSH 页面地址的路径换成 `/dsh-notes-app` 即可）打开全窗口笔记页——包内 `app.html` 与面板共享 UI v2 和同一套 RPC 数据层，不进会话也能管理笔记（记录 / 文件夹 / 派发 / 导入导出 / 设置全可用）
- **性能**：内存缓存（写入同步回填，列表命中零磁盘读）+ 正文按需加载 + 懒加载分页（每屏 50 条）；面板位置/尺寸/列宽持久化到 `localStorage`
- **模块化工程结构（开发向）**：三端唯一源码按域切片——client 46 片 / app 40 片 / host 双清单 47 片次（manifest 有序逐字节拼接，零插入零改写；7 片双包共源单份，差异片以 `.dist.js` 变体登记）；`scripts/concat-*.cjs` 双包同源组装器 + `build-dist.cjs` 一次刷新四产物（`lib/client.js` + `lib/styles.css` + `app.html` + `index.mjs`）；check 模块化结构契约（序位/共源/变体登记断言）+ 发布面零 BOM 断言（防 DSH 静默 skip 插件事故）；`node check.js --only=39,42` 分节回归（`CHECK_ONLY` 环境变量同效）

## Agent 工具（3 个）

| 工具 | 作用 |
| --- | --- |
| `note_search` | 自由文本 + `tag` / `topic` / `kind` / `folder` 过滤检索（`folder` 兼容文件夹 id 或精确名称，`""` = 未分类；返回瘦身列表，正文用 `note_get` 取） |
| `note_get` | 按 id 读完整正文 + 全部元数据（含派发历史） |
| `note_manage` | 单一入口 CRUD + 整理 + 派发 + 移动：`create` / `list` / `update` / `move` / `delete` / `restore` / `archive` / `dispatch` |

`note_manage { action: 'move', id, folder }`：把笔记移入虚拟文件夹（`folder` 兼容文件夹 id 或精确名称，`""` = 移出到未分类；找不到文件夹直接报错，不写悬空引用）。文件夹本身的新建/重命名/删除/排序由面板的 `notes-folders` RPC 管理。

`note_manage` 的 `create` / `update` 另支持 `injectRole`（`'convention'` / `'reference'`，仅 `inject: true` 时有意义，缺省 `convention`）：`convention` = 须遵守的行为规则（「用户约定」桶），`reference` = 事实性补充信息（「参考资料」桶，agent 按需取用）；按 `kind` 推断的建议——`decision`/`todo` → `convention`，`note`/`link`/`quote` → `reference`。

`note_manage` 的 `create` / `update` 另支持 `recall`（布尔，默认 `true`）：**已退役兼容字段（deprecated，0.4.5-A 写侧退役）**——原控制目录索引注入，该功能已于 0.4.4-E 整体移除（目录段唯挂载行源）；入参仍接受、存量 front-matter 行照常解析（读写兼容，存量零迁移零删除），但新写不再落盘，对注入无任何效果（笔记永远可被 `note_search` 检索）。

`note_manage { action: 'dispatch', id, targetSessionId? }`：不传 `targetSessionId` 时返回当前活跃会话列表供选择，传了则把该待办注入目标会话并唤醒它开始工作。

## 数据位置

笔记是 `~/.dsh/notes/` 下的独立 Markdown 文件（YAML front-matter + 正文），**纯本地、不上传**；卸载插件不删数据。

```
~/.dsh/notes/
  n-xxxxxxxx.md        # 一条笔记 = 一个文件
  n-xxxxxxxx.md.bak    # 归档/覆盖时的备份
  .history/            # 快照式版本历史（每次保存前自动快照上一版；详见「版本历史」）
    n-xxxxxxxx/        # 按笔记分目录
      2026-09-17T06-02-34.123Z.ab1.cd2.md   # <UTC 时间戳>.<内容 hash>.md（纯文本，不压缩不加密）
  assets/              # 图片资产（base64 文本落盘；正文以 ![](assets/xxx) 相对路径引用；孤儿资产可用「设置 → 资产清理」清理）
  folders.json         # 虚拟文件夹清单 [{id, name, order}]（缺失/损坏自动兜底为空清单，不影响笔记主流程）
  settings.json        # 面板设置（LLM 模型选配、staleDays 时效阈值、injectBudgetChars 注入预算等；0.4.4-E 起 catalogEnabled 为惰性死键——功能已拆，存量不迁移）
  perf-report.json     # 面板性能遥测（可随时删除）
  models/              # 语义检索向量模型 host 缓存（bge-small-zh-v1.5，约 23MB；首次启用时下载，可删——下次启用重新下载）
```

**版本历史（快照式）**：每次保存落盘前，host 自动把被替换的上一版快照进 `.history/<笔记 id>/`（与编辑器防抖对齐，一次真实保存 = 一份快照；无变化的重复保存按内容 hash 去重跳过）。保留策略：1 小时内每版全留 → 当天每小时 1 版 → 7 天内每天 1 版 → 超 7 天淘汰；单笔记最多 20 版；全库 `.history` 总预算 50MB（超限时跨笔记淘汰最旧快照）。回收站「彻底删除」会连带清空该笔记的整棵历史。历史是本地安全网：导出默认**不含** `.history`（RPC `notes-export` 加 `includeHistory: true` 才连带），导入前自动备份恒含历史，导入合并仅对库内不存在的新笔记连带其历史（同 id 冲突跳过，两库历史不混杂）。

首次启动若检测到旧的开发版笔记目录（`<repo>/notes/`），会**一次性复制**缺失的文件到 `~/.dsh/notes`（只复制、不删除，同名跳过）。

```yaml
---
id: n-xxxxxxxx
title: 标题
topic: 主题            # LLM 自动识别
workspace: 工作区名     # 取会话 cwd 目录名
folder: ""             # 虚拟文件夹 id（folders.json 清单内）；"" = 未分类
tags: tag1, tag2
kind: note             # note/decision/todo/link/quote
status: active         # active/pinned/resolved/superseded
inject: false          # 是否注入系统提示（注入为上下文总开关）
injectRole: convention # 注入角色（仅 inject=true 时落盘/生效）：convention=约定·须遵守的行为规则 / reference=资料·事实性补充信息（agent 按需取用）；缺省 convention
injectTo: []           # 注入范围多选：[] = 所有会话（默认）/ [会话短id,...] = 仅限这些会话（存量 global/workspace 值按所有会话容错）
                       # （recall 行已退役：0.4.5-A 起不再写入；存量文件的 recall 行保留并照常解析，对注入无效果）
injectEver: false      # 曾注入粘性标记（inject 曾置 true 即永久 true，只读）
sensitive: false       # 敏感笔记（注入时正文按行打码脱敏）
useCount: 0            # 使用遥测（note_get 命中计数，60s 防抖落盘）
createdAt: ISO-8601
updatedAt: ISO-8601
sessionId: 来源会话
cwd: 来源工作目录
contractType: ""        # 契约分型（"" = 普通笔记；dispatch-schedule = 定时派发约定；其余值系统内部流程管理）
schedule: {...}        # 定时派发声明 + 机器状态（仅 contractType=dispatch-schedule 落盘，JSON 单行：{at|every, target, action, enabled, anchor?, dow?, lastFiredAt?, lastRun?, lastError?, runLog?}；anchor='HH:MM' 锚定本地时刻，dow=0-6 每周星期几；runLog=执行记录伴生笔记 id 软链（「执行记录 · @标题」，kind=log + 执行记录夹），派发成功即懒创建回写）
dispatches: []         # 派发历史（会话/要求/时间/done）
mergedFrom: []         # 归档合并来源 id
archivedAt: ""
deleted: "false"       # 软删除标记
---

正文 Markdown
```

向后兼容：旧文件缺 `inject`/`kind`/`status`/`injectRole`/`injectTo`/`folder`/`recall`/`sensitive`/`injectEver`/`useCount` 字段时自动兜底（`folder` 缺省为未分类；`recall` 缺省为 true；`injectRole` 缺省为 `convention`；`sensitive`/`injectEver` 缺省 false；`useCount` 缺省 0，存量笔记零迁移；无 `inject` 时回退按 `tags` 含 `convention` 判定）。`folder` 指向清单外 id（如 folders.json 损坏或被外部改乱）时按未分类对待，删除文件夹会主动把其下笔记的 `folder` 清空回退未分类。

## 权限与实现

- **Host 端**：`inject: ['fs', 'sandboxPolicy']`，只需笔记读写与写策略；`llm` / `agents` / `systemPrompt` / `sessionPersistence` / `workspaceRegistry` 均按需 `ctx.get` + 存在性守卫，缺失时对应功能降级（如无 LLM 时不自动分类）
- **Client 端**：`inject: ['slots']`，注册 4 个 Slot 注入点——会话头部按钮（`conversation.session.header.actions`，order 40）、悬浮气泡（`shell.overlay` 199）、浮窗面板（200）、选区捕获（201）
- **通信**：client 经 `fetch('/dsh-notes')` POST `{method, args}` 调用 host 的 RPC（笔记 CRUD / 搜索 / 归档 / 派发 / 导入导出 / 设置 / `notes-folders` 文件夹管理等方法 + 1 个存活探测 `notes-ping`）；样式经 `notes-css` 下发并注入 `<style>`，零外部运行时依赖；宿主另注册 `GET /dsh-notes-app` 页面路由，直接返回包内 `app.html`（text/html，非 GET/HEAD 405）

## 源码与开发

- 仓库：<https://github.com/PPawnsir/dsh-notes-plugin>
- 本包（`packages/dsh-notes-plugin/`）由开发版模块化源码生成：`index.mjs` 为 host 端 ESM 静态包（`src/host/**` 按 `manifest.dist.js` 拼接写盘），`lib/client.js` 由 `scripts/build-dist.cjs` 从 `src/client/**` 拼接产物机械转换（带转换计数断言，漏改即中止），`app.html` 为 `/dsh-notes-app` 全窗口笔记页（`src/app/**` 拼接产物；与 `design/notes-ui-v2.html` 原型共享同一套 UI/交互，仅数据层不同）
- 回归测试（内存 mock，不触碰真实笔记）：

```sh
node scripts/build-dist.cjs           # 改完 src/**（client/host/app/shared/styles）后一次性刷新四产物：lib/client.js + lib/styles.css + app.html + index.mjs
node --check packages/dsh-notes-plugin/index.mjs
node --check packages/dsh-notes-plugin/lib/client.js
node check.js                         # 1326 例回归（host 全链路 + 静态包 + client UI 面 + 虚拟文件夹 + 目录段挂载行 + 导入导出 + 半独立页 + 双模式编辑器 + 敏感脱敏 + 注入增强 + 遥测/双链 + 快照式历史引擎 + 模块化结构契约 + README.en 双语 + i18n 守卫 + 笔记网络守卫/README 哲学节）
npm run e2e                           # 浏览器 e2e（Playwright + 内置 mock host，71 用例 649 断言：加载/CRUD/搜索/注入管理与挂载弹框/日志同权/拖拽/回收站/导出/机器档翻档案/文件夹sys/hidden显隐/休眠派发/执行记录跳转/整理弹卡/机密横幅与读取记录/⋯ 溢出菜单边界翻转/挂载弹层范围区追加会话等；需 chromium 或系统 Chrome）
```

详见 [DEVELOPMENT.md](https://github.com/PPawnsir/dsh-notes-plugin/blob/main/DEVELOPMENT.md)。

## 发版

发布走 [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers)（OIDC）：**不需要 npm token，不需要 OTP，本地不需要登录 npm**。`.github/workflows/release.yml` 拿 GitHub Actions 的 OIDC 身份直接换发布权限，并附 SLSA provenance。

> **触发条件是「发布一个 GitHub Release」，不是推 tag。**
> 只 `git push --tags` 不会发布任何东西——tag 会静静躺在那里。

```bash
# 1. 改 packages/dsh-notes-plugin/package.json 的 version，提交
git commit -am "release: vX.Y.Z——<摘要>"

# 2. 打 tag 并推送（这一步还没有发布）
git tag vX.Y.Z && git push origin main --tags

# 3. 创建 GitHub Release —— 这一步才真正触发发布
gh release create vX.Y.Z --title "vX.Y.Z — <标题>" --notes-file <notes.md>
```

workflow 随后自动跑 build → check → `npm publish --provenance`，并校验 tag 与 `packages/dsh-notes-plugin/package.json` 版本一致（不一致直接失败）。

几个已知的坑：

- **registry 有复制延迟**：workflow 显示 `✅ Published` 后，`npm view` 仍可能有 1–5 分钟看到旧版本（Fastly `max-age=300`）。以 workflow 日志为准，不要据此判断失败而重试——重试只会撞上 E409「版本已存在」。
- **别去折腾 npm token**：npm 正在[系统性废止 bypass-2FA 的 granular token](https://github.blog/changelog/2026-07-31-restricting-npm-bypass-2fa-granular-access-tokens/)。`release.yml` 不依赖任何 token，发布失败请先看 workflow 日志，而不是 token 配置。
- **一次性前置配置**：首次使用前在 npmjs.com 上把包 `dsh-notes-plugin` 的 Settings → Publishing access → Trusted Publishers 里 Add Trusted Publisher（Provider: GitHub Actions · Owner: PPawnsir · Repository: dsh-notes-plugin · Workflow: release.yml）。未配置前 workflow 会在 publish 步失败，属预期。
- **兜底路径**：`.github/workflows/publish.yml`（NPM_TOKEN）保留为手动兜底（Run workflow 触发），仅在 OIDC 不可用时使用。

## License

MIT
