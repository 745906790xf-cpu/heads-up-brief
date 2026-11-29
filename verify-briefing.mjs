import { generateBriefing, SAMPLE_MEETING } from './briefing.js';
const pages = generateBriefing(SAMPLE_MEETING);
console.log('PAGES:', pages.length);
let ok = true;
const wide = /[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6\u4E00-\u9FFF]/;
for (const p of pages) {
  const lines = p.text.split('\n');
  if (lines.length > 9) { ok = false; console.log('TOO MANY LINES', lines.length, p.section); }
  for (const l of lines) {
    let w = 0; for (const ch of l) w += wide.test(ch) ? 2 : 1;
    if (w > 30) { ok = false; console.log('WIDE LINE', w, l); }
  }
}
console.log('CONSTRAINTS_OK:', ok);
console.log('SECTIONS:', pages.map(p => p.section).join(','));
console.log('--- PAGE 1 ---'); console.log(pages[0].text);
console.log('--- 待决页 ---'); console.log(pages.find(p => p.section === '待决').text);
// 空输入也不能崩
const empty = generateBriefing({ title: '', time: '', location: '', agenda: '', attendees: '', notes: '' });
console.log('EMPTY_INPUT_PAGES:', empty.length);
