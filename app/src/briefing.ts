/**
* briefing.ts — 会前简报生成器（纯本地规则实现，离线可用，不依赖任何付费 API）
*
* 输入：用户在手机端贴入的会议信息（标题/时间/地点/议程/参会人/笔记）
* 输出：按 Even G2 屏幕规格（576×288 单色绿屏）分页好的简报页数组，
* 每页是一个字符串，可直接塞进 SDK 的 TextContainer。
*
* G2 显示约束（设计依据）：
* - 画布 576×288，无动画、无任意像素绘制，只有文本容器
* - 按等宽字体估算：每行约 28 个半角单位（CJK 字符按 2 单位计），每页 7 行正文
* - 交互只有镜腿/指环的点按、双击、滑动 → 分页必须显式标注页码与操作提示
*/

export interface MeetingInput {
title: string;
time: string;
location: string;
/** 每行一条议程 */
agenda: string;
/** 每行一位，格式：姓名 — 背景/关注点 */
attendees: string;
/** 自由笔记，生成器会从中抽取待决事项 */
notes: string;
}

export interface BriefingPage {
section: string;
/** 已按 G2 行宽折行、含页眉页脚的完整页面文本 */
text: string;
}

/** 每行最大宽度（半角单位） */
const LINE_UNITS = 28;
/** 每页正文最大行数（页眉 1 行 + 页脚 1 行之外） */
const BODY_LINES = 7;

/** 字符显示宽度：CJK 及全角按 2，其余按 1 */
function charUnits(ch: string): number {
return /[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6\u4E00-\u9FFF]/.test(ch)
? 2
: 1;
}

/** 按显示宽度折行 */
export function wrapLine(line: string, width = LINE_UNITS): string[] {
const out: string[] = [];
let cur = '';
let curW = 0;
for (const ch of line) {
const w = charUnits(ch);
if (curW + w > width && cur) {
out.push(cur);
cur = '';
curW = 0;
}
cur += ch;
curW += w;
}
if (cur) out.push(cur);
return out.length? out: [''];
}

function linesOf(block: string): string[] {
return block
.split(/\r?\n/)
.map((s) => s.replace(/^[\s\-*•·]+/, '').trim())
.filter(Boolean);
}

/** 待决事项关键词：中英双语，命中即抽到「待决事项」页 */
const DECISION_HINTS = [
'待决', '决定', '确认', '审批', '拍板', '投票', '签字', '批准',
'decision', 'decide', 'approve', 'approval', 'sign-off', 'sign off',
'todo', 'to-do', '待定', '未定', '?', '？',
];

function extractDecisions(agenda: string[], notes: string[]): string[] {
const pool = [...agenda,...notes];
const hits = pool.filter((line) => {
const low = line.toLowerCase();
return DECISION_HINTS.some((h) => low.includes(h.toLowerCase()));
});
return [...new Set(hits)].slice(0, 6);
}

/** 分页中间形态：正文块 + 所属会议标题，最后统一拼页眉/页脚 */
interface RawPage {
section: string;
chunk: string[];
title: string;
}

/** 把一个分区的正文行切成若干页（中间形态） */
function paginate(section: string, title: string, bodyLines: string[]): RawPage[] {
const wrapped: string[] = [];
for (const l of bodyLines) wrapped.push(...wrapLine(l));
const chunks: string[][] = [];
for (let i = 0; i < wrapped.length; i += BODY_LINES) chunks.push(wrapped.slice(i, i + BODY_LINES));
if (chunks.length === 0) chunks.push(['（无内容）']);
return chunks.map((chunk) => ({ section, chunk, title}));
}

export function generateBriefing(input: MeetingInput): BriefingPage[] {
const title = input.title.trim() || '未命名会议';
const agenda = linesOf(input.agenda);
const attendees = linesOf(input.attendees);
const notes = linesOf(input.notes);
const decisions = extractDecisions(agenda, notes);

const raw: RawPage[] = [];

// 1) 会前速览
raw.push(
...paginate('速览', title, [
`会议：${title}`,
input.time.trim()? `时间：${input.time.trim()}`: '时间：未填',
input.location.trim()? `地点：${input.location.trim()}`: '',
`议程 ${agenda.length} 项 · 参会 ${attendees.length} 人`,
decisions.length? `待决事项 ${decisions.length} 项`: '无明确待决事项',
agenda.length? `首项议程：${agenda[0]}`: '尚未填写议程',
].filter(Boolean)),
);

// 2) 议程要点
raw.push(
...paginate('议程', title,
agenda.length? agenda.map((a, i) => `${i + 1}. ${a}`): ['（未填写议程）']),
);

// 3) 参会人背景
raw.push(
...paginate('参会人', title,
attendees.length? attendees.map((a) => `· ${a}`): ['（未填写参会人）']),
);

// 4) 待决事项
raw.push(
...paginate('待决', title,
decisions.length? decisions.map((d) => `! ${d}`): ['本次会议无明确待决事项', '如有临时决策，请当场记录结论']),
);

// 5) 开场提醒
const opener = agenda.length
? `开场先对齐第一项：「${agenda[0]}」`
: '开场先确认本次会议目标';
raw.push(
...paginate('提醒', title, [
opener,
decisions.length? `别忘了推进 ${decisions.length} 项待决`: '留意会议中冒出的新待决事项',
attendees.length? `留意每位参会人的关切点（共 ${attendees.length} 人）`: '',
'结束前复述结论与负责人',
].filter(Boolean)),
);

const total = raw.length;
return raw.map((p, i) => ({
section: p.section,
text: [
`[${p.section}] ${p.title} ${i + 1}/${total}`,
...p.chunk,
i < total - 1? '— 点按:下一页 双击:上一页': '— 最后一页 双击:上一页',
].join('\n'),
}));
}

/** 演示用示例会议（页面首次打开时预填，方便直接体验/录演示） */
export const SAMPLE_MEETING: MeetingInput = {
title: 'Q3 产品评审会',
time: '今天 14:00',
location: '3F 会议室 / 线上',
agenda: [
'回顾 Q2 上线数据与留存',
'确认新版首页改版方案',
'审批 Q3 推广预算',
'决定灰度发布的比例与时间',
].join('\n'),
attendees: [
'王总 — 决策人，关注投入产出比',
'李工 — 技术负责人，负责评估排期',
'陈设计 — 主设计师，主讲改版方案',
'赵运营 — 负责推广预算与渠道',
].join('\n'),
notes: ['预算上限待确认？', '灰度比例 5% 还是 20% 未定', '上次遗留：埋点口径需统一'].join('\n'),
};
