# Even Hub SDK — API Feature Requests（HeadsUp Brief 开发实录）

以下 5 条均来自本项目开发中真实遇到的限制，按影响排序。

## 1. 文本度量与自动分页 API（最想要）
G2 是 576×288 固定画布，但 SDK 没有提供字体度量：开发者不知道一行能放多少字，只能自己猜——而且 CJK 字符与拉丁字符宽度不同、混排时误差更大，猜错就是溢出或大片空白。本项目为此手写了一个按显示宽度（CJK=2 单位）折行的引擎。
**请求**：提供 `measureText(text)` / 容器级自动折行与溢出分页能力，或至少公开默认字体的字符宽度表。

## 2. 桥可用性检测（waitForEvenAppBridge 的超时/环境判断）
在普通浏览器里调用 `waitForEvenAppBridge()` 永远不 resolve 也不 reject，开发者只能自己用 Promise.race 拼超时来区分「在 Even App 内 / 不在」。同一个应用要在眼镜端和普通浏览器双跑是刚需（调试、演示、降级预览）。
**请求**：提供 `isEvenAppEnvironment()` 同步判断，或给 `waitForEvenAppBridge({ timeout })` 加超时参数并在超时时 reject。

## 3. 无头（headless）模拟器 / CI 模式
官方模拟器是桌面 GUI 程序，依赖 webkit2gtk 等图形库，在常见的无头 CI/云开发容器里直接无法启动（本项目实测报错 `libwebkit2gtk-4.1.so.0: cannot open shared object file`）。这意味着 G2 应用没法做自动化回归测试。
**请求**：模拟器提供 `--headless` 模式：加载页面、注入模拟手势事件、导出 576×288 渲染截图，供 CI 做视觉回归。

## 4. 内置语音转文字（ASR）API
G2 有四麦阵列，SDK 只给 16kHz PCM 原始音频流，「语音助手」类应用必须自己再接一家 ASR 服务（注册、密钥、网络、费用全套）。而 AI Assistants 赛道的示例方向（语音简报、语音回邮件）几乎都卡在这一步。
**请求**：提供系统级 `speechToText()`：开始/停止录音后直接回最终转写文本（可走手机端系统识别能力），PCM 流保留给高级场景。

## 5. 文本容器的流式/增量更新语义
`textContainerUpgrade` 虽有 contentOffset/contentLength 字段，但文档没有说明追加/局部替换的语义与边界行为；AI 生成内容是逐字产出的，开发者不敢用增量更新，只能整页重发，既费蓝牙带宽也闪屏。
**请求**：明确并文档化增量更新语义（追加、区间替换），或提供 `appendText(containerID, text)` 这样的高层 API，支持流式呈现 LLM 输出。
