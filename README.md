# HeadsUp Brief · 会前简报（Even G2）

> Heads Up: Even Realities Hackathon 参赛作品（AI Assistants & Work 赛道）

开会前最慌的时刻，是走进会议室的那 30 秒：议程是什么、谁来、哪些事今天必须拍板？
**HeadsUp Brief** 让你在手机上把会议信息贴进来，一键生成结构化简报，分页推送到 Even G2 眼镜上——抬头就能看，不用低头翻手机。

## 功能

- **贴入即生成**：粘贴会议标题、时间、地点、议程、参会人、相关笔记，自动生成 5 个分区的简报：
  1. **速览**：会议名/时间/地点/议程数/参会人数/待决数/首项议程
  2. **议程要点**：逐项编号
  3. **参会人背景**：每人的角色与关注点
  4. **待决事项**：从议程和笔记中自动抽取含「确认/决定/审批/待定/?」等信号的行——今天必须拍板的事不漏掉
  5. **开场提醒**：开场对齐第一项、待决推进、结束前复述结论与负责人
- **为 G2 而生的分页**：按 576×288 单色绿屏的真实约束做排版——CJK 按双宽折行、每页 ≤7 行正文、每页带分区名+页码+操作提示（点按:下一页 双击:上一页）。
- **眼镜端交互**：镜腿/指环 点按=下一页、双击=上一页、滑动翻页（Even Hub SDK 事件）；手机端页面同步预览同一块 576×288 屏幕。
- **离线可用、零成本**：简报生成是纯本地规则引擎，不调用任何付费 API，不上传会议内容。

## 运行方式

```bash
cd app
npm install
npm run dev          # 开发预览 http://localhost:5173
npm run build        # 生产构建 → dist/
npx evenhub pack app.json dist   # 打包为 .ehpk（已验证可生成 out.ehpk）
```

- 在普通浏览器打开即可体验完整流程（内置 576×288 模拟屏，预填了一个示例会议）。
- 在 Even App WebView / 官方模拟器中打开时，会自动连接 Even Hub SDK 桥，把简报以原生文本容器推送到 G2 并响应镜腿手势。
- 官方模拟器：`npm install -g @evenrealities/evenhub-simulator` 后 `evenhub-simulator http://localhost:5173`（需要桌面图形环境）。

## G2 显示设计说明

| 约束 | 设计应对 |
|---|---|
| 576×288 单色绿屏/眼 | 单一全屏文本容器；等宽字体；只用文字层级（分区名/编号/符号）不用颜色 |
| 无摄像头、无扬声器 | 不依赖扫码与语音播报；输入在手机端完成，眼镜只负责「看」 |
| SDK 只有容器式显示、无任意绘制/动画 | 全部信息结构化为文本页；翻页即整页替换（textContainerUpgrade） |
| 输入只有镜腿触控/R1 指环 | 交互收敛为两个动作：点按前进、双击后退；每页页脚印着操作提示 |
| 中英文混排宽度不一 | 折行算法按显示宽度计算：CJK/全角=2 单位、半角=1 单位，每行 ≤28 单位 |

## 技术栈

Vite + TypeScript + `@evenrealities/even_hub_sdk`（0.0.16）；简报引擎为零依赖纯函数（`app/src/briefing.ts`），可独立测试（`verify-briefing.mjs`）。

## 目录

- `app/` — 应用源码（`src/briefing.ts` 简报引擎、`src/main.ts` 界面与 SDK 推送、`app.json` 清单）
- `feature-requests.md` — 对 Even Hub SDK 的 API 改进建议（≤5 条，均来自真实开发中遇到的限制）
- `progress.md` — 开发进度与验证记录
- `evidence/` — 运行截图与验证日志
