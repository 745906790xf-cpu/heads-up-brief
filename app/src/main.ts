import './style.css';
import {
  waitForEvenAppBridge,
  TextContainerProperty,
  TextContainerUpgrade,
  CreateStartUpPageContainer,
  OsEventTypeList,
  type EvenAppBridge,
} from '@evenrealities/even_hub_sdk';
import { generateBriefing, SAMPLE_MEETING, type BriefingPage, type MeetingInput } from './briefing';

/** G2 画布规格：576×288，单色绿 */
const G2_WIDTH = 576;
const G2_HEIGHT = 288;
const CONTAINER_ID = 1;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const els = {
  title: $<HTMLInputElement>('f-title'),
  time: $<HTMLInputElement>('f-time'),
  location: $<HTMLInputElement>('f-location'),
  agenda: $<HTMLTextAreaElement>('f-agenda'),
  attendees: $<HTMLTextAreaElement>('f-attendees'),
  notes: $<HTMLTextAreaElement>('f-notes'),
  generate: $<HTMLButtonElement>('btn-generate'),
  prev: $<HTMLButtonElement>('btn-prev'),
  next: $<HTMLButtonElement>('btn-next'),
  screen: $<HTMLPreElement>('g2-screen'),
  pageInfo: $<HTMLSpanElement>('page-info'),
  status: $<HTMLDivElement>('bridge-status'),
};

let pages: BriefingPage[] = [];
let pageIndex = 0;
let bridge: EvenAppBridge | null = null;
let glassesReady = false;

function readInput(): MeetingInput {
  return {
    title: els.title.value,
    time: els.time.value,
    location: els.location.value,
    agenda: els.agenda.value,
    attendees: els.attendees.value,
    notes: els.notes.value,
  };
}

function renderPreview() {
  if (!pages.length) {
    els.screen.textContent = '在左侧填入会议信息，\n点击「生成简报并推送」。';
    els.pageInfo.textContent = '0 / 0';
    return;
  }
  els.screen.textContent = pages[pageIndex].text;
  els.pageInfo.textContent = `${pageIndex + 1} / ${pages.length} · ${pages[pageIndex].section}`;
}

async function pushToGlasses() {
  if (!bridge || !pages.length) return;
  const content = pages[pageIndex].text;
  if (!glassesReady) {
    await bridge.createStartUpPageContainer(
      new CreateStartUpPageContainer({
        containerTotalNum: 1,
        textObject: [
          new TextContainerProperty({
            xPosition: 0,
            yPosition: 0,
            width: G2_WIDTH,
            height: G2_HEIGHT,
            containerID: CONTAINER_ID,
            containerName: 'briefing',
            content,
            isEventCapture: 1,
            paddingLength: 12,
          }),
        ],
      }),
    );
    glassesReady = true;
    els.status.textContent = '眼镜端：已创建简报页，点按镜腿翻页、双击回退';
  } else {
    await bridge.textContainerUpgrade(
      new TextContainerUpgrade({ containerID: CONTAINER_ID, containerName: 'briefing', content }),
    );
  }
}

async function gotoPage(next: number) {
  if (!pages.length) return;
  pageIndex = Math.min(Math.max(next, 0), pages.length - 1);
  renderPreview();
  try {
    await pushToGlasses();
  } catch (e) {
    console.warn('推送眼镜失败（预览模式下可忽略）', e);
  }
}

async function regenerate() {
  pages = generateBriefing(readInput());
  pageIndex = 0;
  glassesReady = false; // 输入变了，重新创建起始页容器
  renderPreview();
  try {
    await pushToGlasses();
  } catch (e) {
    console.warn('推送眼镜失败（预览模式下可忽略）', e);
  }
}

/** 连接 Even App 桥：在眼镜 WebView 里才有桥；普通浏览器/模拟器无桥时走预览模式 */
async function connectBridge() {
  try {
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('bridge timeout')), 3000),
    );
    bridge = await Promise.race([waitForEvenAppBridge(), timeout]);
    els.status.textContent = '眼镜端：已连接 Even App 桥，生成简报后将推送到 G2';
    bridge.onEvenHubEvent((event) => {
      const type = event.textEvent?.eventType ?? event.sysEvent?.eventType;
      if (type === OsEventTypeList.CLICK_EVENT) void gotoPage(pageIndex + 1);
      else if (type === OsEventTypeList.DOUBLE_CLICK_EVENT) void gotoPage(pageIndex - 1);
      else if (type === OsEventTypeList.SCROLL_BOTTOM_EVENT) void gotoPage(pageIndex + 1);
      else if (type === OsEventTypeList.SCROLL_TOP_EVENT) void gotoPage(pageIndex - 1);
    });
  } catch {
    bridge = null;
    els.status.textContent = '眼镜端：未检测到 Even App 桥（浏览器预览模式，右侧为 576×288 模拟屏）';
  }
}

function fillSample() {
  els.title.value = SAMPLE_MEETING.title;
  els.time.value = SAMPLE_MEETING.time;
  els.location.value = SAMPLE_MEETING.location;
  els.agenda.value = SAMPLE_MEETING.agenda;
  els.attendees.value = SAMPLE_MEETING.attendees;
  els.notes.value = SAMPLE_MEETING.notes;
}

fillSample();
els.generate.addEventListener('click', () => void regenerate());
els.prev.addEventListener('click', () => void gotoPage(pageIndex - 1));
els.next.addEventListener('click', () => void gotoPage(pageIndex + 1));
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') void gotoPage(pageIndex + 1);
  if (e.key === 'ArrowLeft') void gotoPage(pageIndex - 1);
});

void connectBridge().then(() => regenerate());
