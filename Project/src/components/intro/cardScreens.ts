// Canvas-drawn WORKSPACE feature screens used as live textures on the intro ribbon.
// All drawing is done in a fixed 1024 x 644 coordinate space (card aspect 2.1 : 1.32).

export const CARD_PX_W = 1024;
export const CARD_PX_H = 644;

type Ctx = CanvasRenderingContext2D;

const NAVY = "#1E3A8A";
const NAVY_SOFT = "#DBEAFE";
const INK = "#0F172A";
const MUTED = "#64748B";
const LINE = "#E2E8F0";
const BG = "#F1F5F9";
const WHITE = "#FFFFFF";
const GREEN = "#10B981";
const AMBER = "#F59E0B";
const RED = "#EF4444";
const VIOLET = "#7C3AED";

let FONT = "sans-serif";
export function setCardFont(family: string) {
  if (family) FONT = family;
}

const W = CARD_PX_W;
const H = CARD_PX_H;
const TAU = Math.PI * 2;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeIO = (t: number) => t * t * (3 - 2 * t);

function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill?: string, stroke?: string) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = 2;
    c.stroke();
  }
}

function tx(
  c: Ctx,
  s: string,
  x: number,
  y: number,
  size: number,
  color: string,
  weight = 400,
  align: CanvasTextAlign = "left"
) {
  c.font = `${weight} ${size}px ${FONT}`;
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillText(s, x, y);
}

function dot(c: Ctx, x: number, y: number, r: number, fill: string) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}

function avatar(c: Ctx, x: number, y: number, r: number, fill: string, initials: string) {
  dot(c, x, y, r, fill);
  tx(c, initials, x, y + 1, r * 0.8, WHITE, 700, "center");
}

function bar(c: Ctx, x: number, y: number, w: number, h: number, pct: number, color: string) {
  rr(c, x, y, w, h, h / 2, LINE);
  if (pct > 0) rr(c, x, y, Math.max(h, w * clamp(pct)), h, h / 2, color);
}

function chip(c: Ctx, label: string, x: number, y: number, fg: string, bg: string, size = 15) {
  c.font = `700 ${size}px ${FONT}`;
  const w = c.measureText(label).width + size * 1.3;
  rr(c, x, y - size * 0.85, w, size * 1.7, size * 0.85, bg);
  tx(c, label, x + w / 2, y + 1, size, fg, 700, "center");
  return w;
}

function chrome(c: Ctx, path: string, title: string, subtitle: string) {
  c.fillStyle = BG;
  c.fillRect(0, 0, W, H);
  c.fillStyle = WHITE;
  c.fillRect(0, 0, W, 60);
  c.fillStyle = LINE;
  c.fillRect(0, 59, W, 2);
  ["#F87171", "#FBBF24", "#34D399"].forEach((col, i) => dot(c, 30 + i * 22, 30, 7, col));
  rr(c, 112, 15, 380, 30, 15, BG);
  tx(c, "workspace.app/" + path, 132, 31, 16, MUTED);
  rr(c, W - 166, 14, 140, 32, 16, NAVY);
  tx(c, "WORKSPACE", W - 96, 31, 15, WHITE, 700, "center");
  tx(c, title, 40, 100, 34, INK, 700);
  tx(c, subtitle, 40, 134, 18, MUTED);
}

/* ---------------- screens ---------------- */

function drawDashboard(c: Ctx, t: number) {
  chrome(c, "dashboard", "หน้าแรก", "ภาพรวมงานของทีมวันนี้");
  const stats: [string, string, string][] = [
    ["งานทั้งหมด", "24", NAVY],
    ["กำลังทำ", "08", "#2563EB"],
    ["รอตรวจ", "05", AMBER],
    ["เสร็จแล้ว", "11", GREEN],
  ];
  const sw = (W - 80 - 3 * 18) / 4;
  stats.forEach(([label, val, col], i) => {
    const x = 40 + i * (sw + 18);
    rr(c, x, 160, sw, 112, 18, WHITE);
    rr(c, x + 20, 180, 10, 10, 5, col);
    tx(c, label, x + 40, 186, 17, MUTED, 400);
    tx(c, val, x + 20, 236, 44, INK, 700);
  });
  // weekly chart
  rr(c, 40, 292, 590, 316, 18, WHITE);
  tx(c, "งานที่เสร็จรายสัปดาห์", 64, 324, 20, INK, 700);
  const days = ["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"];
  const base = [0.45, 0.7, 0.55, 0.9, 0.75, 0.35, 0.5];
  days.forEach((d, i) => {
    const bh = 190 * base[i] * (0.86 + 0.14 * Math.sin(t * 1.6 + i * 0.9));
    const x = 78 + i * 76;
    rr(c, x, 560 - bh, 40, bh, 10, i === 3 ? NAVY : NAVY_SOFT);
    tx(c, d, x + 20, 584, 16, MUTED, 400, "center");
  });
  // due soon list
  rr(c, 650, 292, 334, 316, 18, WHITE);
  tx(c, "ใกล้ถึงกำหนด", 674, 324, 20, INK, 700);
  const due: [string, number, string][] = [
    ["สไลด์นำเสนอโปรเจกต์", 0.8, NAVY],
    ["รายงานประจำเดือน", 0.55, AMBER],
    ["ออกแบบโปสเตอร์", 0.3, RED],
  ];
  due.forEach(([name, pct, col], i) => {
    const y = 372 + i * 76;
    tx(c, name, 674, y, 18, INK, 400);
    const live = clamp(pct + 0.05 * Math.sin(t * 1.2 + i));
    bar(c, 674, y + 22, 230, 10, live, col);
    tx(c, Math.round(live * 100) + "%", 960, y + 27, 16, MUTED, 700, "right");
  });
}

function drawKanban(c: Ctx, t: number) {
  chrome(c, "tasks", "บอร์ดงาน", "ลากการ์ดเพื่อเปลี่ยนสถานะงาน");
  const cols: [string, string][] = [
    ["ต้องทำ", MUTED],
    ["กำลังทำ", "#2563EB"],
    ["รอตรวจ", AMBER],
    ["เสร็จแล้ว", GREEN],
  ];
  const cw = (W - 80 - 3 * 18) / 4;
  const items: [string, string, number][][] = [
    [["เก็บข้อมูลแบบสอบถาม", "วิจัย", 0], ["ร่างงบประมาณ", "การเงิน", 0.1]],
    [["ทำหน้า Landing", "เว็บ", 0.6], ["ตัดต่อวิดีโอ", "สื่อ", 0.4]],
    [["รายงานบทที่ 3", "วิชา DX", 1]],
    [["สรุปประชุมทีม", "ทั่วไป", 1], ["โลโก้ใหม่", "ออกแบบ", 1]],
  ];
  const tagCol = [NAVY, VIOLET, AMBER, GREEN];
  cols.forEach(([name, col], i) => {
    const x = 40 + i * (cw + 18);
    rr(c, x, 160, cw, 450, 18, "#E8EEF7");
    dot(c, x + 24, 190, 6, col);
    tx(c, name, x + 40, 191, 18, INK, 700);
    tx(c, String(items[i].length), x + cw - 22, 191, 16, MUTED, 700, "right");
    items[i].forEach(([title, tag, pct], k) => {
      const y = 218 + k * 112;
      rr(c, x + 12, y, cw - 24, 98, 14, WHITE);
      chip(c, tag, x + 26, y + 24, WHITE, tagCol[i], 13);
      tx(c, title, x + 26, y + 56, 17, INK, 700);
      bar(c, x + 26, y + 76, cw - 52, 8, pct, col);
    });
  });
  // a card moving from "ต้องทำ" to "กำลังทำ"
  const ph = (t * 0.22) % 1;
  const m = easeIO(clamp((ph - 0.2) / 0.5));
  const x0 = 40 + 12;
  const x1 = 40 + (cw + 18) + 12;
  const y0 = 218 + 2 * 112;
  const x = x0 + (x1 - x0) * m;
  const lift = Math.sin(m * Math.PI) * 18;
  c.save();
  c.shadowColor = "rgba(15,23,42,.22)";
  c.shadowBlur = 24 * (0.4 + Math.sin(m * Math.PI));
  c.shadowOffsetY = 8;
  rr(c, x, y0 - lift, cw - 24, 98, 14, WHITE);
  c.restore();
  rr(c, x, y0 - lift, cw - 24, 98, 14, undefined, m > 0 && m < 1 ? NAVY : undefined);
  chip(c, "ด่วน", x + 14, y0 - lift + 24, WHITE, RED, 13);
  tx(c, "แก้ไขสไลด์ตามคอมเมนต์", x + 14, y0 - lift + 56, 17, INK, 700);
  bar(c, x + 14, y0 - lift + 76, cw - 52, 8, m * 0.25, "#2563EB");
}

function drawChat(c: Ctx, t: number) {
  chrome(c, "chat", "แชททีม", "คุยงานต่อเนื่อง ค้นหาย้อนหลังได้ทุกข้อความ");
  rr(c, 40, 160, 250, 450, 18, WHITE);
  const rooms = ["ทั่วไป", "DX 210 กลุ่มงาน", "ทีมออกแบบ", "ประกาศ", "โปรเจกต์จบ"];
  rooms.forEach((r, i) => {
    const y = 198 + i * 58;
    if (i === 1) rr(c, 52, y - 22, 226, 46, 12, NAVY_SOFT);
    tx(c, "#", 70, y + 1, 20, i === 1 ? NAVY : MUTED, 700);
    tx(c, r, 92, y + 1, 18, i === 1 ? NAVY : INK, i === 1 ? 700 : 400);
    if (i === 2) {
      dot(c, 256, y, 12, RED);
      tx(c, "3", 256, y + 1, 14, WHITE, 700, "center");
    }
  });
  rr(c, 308, 160, 676, 450, 18, WHITE);
  // other (left)
  avatar(c, 344, 214, 20, VIOLET, "ปน");
  rr(c, 374, 188, 330, 56, 18, BG);
  tx(c, "ส่งไฟล์สไลด์เวอร์ชันล่าสุดให้แล้วนะ", 394, 217, 17, INK);
  // own (right)
  rr(c, 600, 262, 360, 56, 18, NAVY);
  tx(c, "ได้เลย เดี๋ยวตรวจแล้วคอมเมนต์ในงาน", 620, 291, 17, WHITE);
  // file bubble
  avatar(c, 344, 372, 20, GREEN, "มก");
  rr(c, 374, 338, 300, 68, 18, BG);
  rr(c, 390, 352, 40, 40, 10, RED);
  tx(c, "PDF", 410, 373, 13, WHITE, 700, "center");
  tx(c, "Slide_Final_v3.pdf", 444, 364, 16, INK, 700);
  tx(c, "2.4 MB", 444, 386, 14, MUTED);
  // own reply
  rr(c, 690, 424, 270, 56, 18, NAVY);
  tx(c, "เยี่ยมมาก ขอบคุณครับ", 710, 453, 17, WHITE);
  // typing indicator
  avatar(c, 344, 512, 20, VIOLET, "ปน");
  rr(c, 374, 490, 90, 44, 18, BG);
  for (let i = 0; i < 3; i++) {
    const a = 0.35 + 0.65 * Math.max(0, Math.sin(t * 6 - i * 0.8));
    dot(c, 400 + i * 19, 512 - a * 4, 6, `rgba(100,116,139,${a})`);
  }
  // input
  rr(c, 326, 552, 640, 44, 22, BG);
  tx(c, "พิมพ์ข้อความ...", 350, 575, 17, MUTED);
  dot(c, 942, 574, 16, NAVY);
  c.strokeStyle = WHITE;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(935, 574);
  c.lineTo(949, 574);
  c.moveTo(943, 567);
  c.lineTo(950, 574);
  c.lineTo(943, 581);
  c.stroke();
}

function drawFiles(c: Ctx, t: number) {
  chrome(c, "files", "คลังไฟล์เอกสาร", "ไฟล์ผูกกับงาน พร้อมประวัติทุกเวอร์ชัน");
  rr(c, 40, 160, 944, 450, 18, WHITE);
  tx(c, "ชื่อไฟล์", 72, 192, 15, MUTED, 700);
  tx(c, "เวอร์ชัน", 560, 192, 15, MUTED, 700);
  tx(c, "อัปโหลดโดย", 680, 192, 15, MUTED, 700);
  tx(c, "อัปเดต", 950, 192, 15, MUTED, 700, "right");
  c.fillStyle = LINE;
  c.fillRect(60, 212, 904, 2);
  const rows: [string, string, string, string, string, string][] = [
    ["PDF", RED, "Slide_Final.pdf", "v3", "ภูมิ", "วันนี้"],
    ["DOC", "#2563EB", "รายงานบทที่ 3.docx", "v5", "มายด์", "เมื่อวาน"],
    ["PNG", VIOLET, "Poster_A3.png", "v2", "ปอนด์", "18 ธ.ค."],
    ["XLS", GREEN, "งบประมาณกิจกรรม.xlsx", "v1", "ฟ้า", "15 ธ.ค."],
  ];
  rows.forEach(([ext, col, name, ver, by, when], i) => {
    const y = 250 + i * 70;
    rr(c, 68, y - 22, 44, 44, 10, col);
    tx(c, ext, 90, y + 1, 13, WHITE, 700, "center");
    tx(c, name, 128, y + 1, 18, INK, 700);
    chip(c, ver, 560, y, NAVY, NAVY_SOFT, 14);
    tx(c, by, 680, y + 1, 17, INK);
    tx(c, when, 950, y + 1, 16, MUTED, 400, "right");
  });
  // uploading row
  const ph = (t * 0.28) % 1;
  const pct = easeIO(clamp(ph / 0.8));
  const y = 540;
  rr(c, 60, y - 30, 904, 64, 14, "#F8FAFC");
  rr(c, 68, y - 22, 44, 44, 10, AMBER);
  tx(c, "ZIP", 90, y + 1, 13, WHITE, 700, "center");
  tx(c, pct >= 1 ? "อัปโหลดเสร็จแล้ว" : "กำลังอัปโหลด Source_Code.zip", 128, y - 8, 17, INK, 700);
  bar(c, 128, y + 12, 600, 9, pct, pct >= 1 ? GREEN : NAVY);
  tx(c, Math.round(pct * 100) + "%", 950, y + 1, 17, pct >= 1 ? GREEN : NAVY, 700, "right");
}

function drawCalendar(c: Ctx, t: number) {
  chrome(c, "calendar", "ปฏิทินงาน", "กำหนดส่งทุกงานขึ้นปฏิทินอัตโนมัติ");
  rr(c, 40, 160, 944, 450, 18, WHITE);
  const days = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
  const cw = 904 / 7;
  days.forEach((d, i) => tx(c, d, 60 + i * cw + cw / 2, 190, 16, MUTED, 700, "center"));
  const ch = 76;
  const events: Record<number, [string, string]> = {
    3: ["ประชุมทีม", "#2563EB"],
    8: ["ส่งรายงาน", RED],
    11: ["นำเสนอ", VIOLET],
    16: ["ตรวจงาน", AMBER],
    19: ["ส่งโปสเตอร์", GREEN],
    24: ["สอบกลางภาค", RED],
    29: ["ปิดโปรเจกต์", NAVY],
  };
  const today = 18;
  for (let k = 0; k < 35; k++) {
    const day = k - 1;
    const x = 60 + (k % 7) * cw;
    const y = 212 + Math.floor(k / 7) * ch;
    if (day < 1 || day > 31) continue;
    if (day === today) {
      const a = 0.55 + 0.45 * Math.sin(t * 3);
      rr(c, x + 4, y + 4, cw - 8, ch - 8, 12, `rgba(30,58,138,${0.06 + 0.08 * a})`, NAVY);
    }
    tx(c, String(day), x + 14, y + 20, 16, day === today ? NAVY : INK, day === today ? 700 : 400);
    const ev = events[day];
    if (ev) {
      rr(c, x + 8, y + 38, cw - 16, 26, 8, ev[1]);
      tx(c, ev[0], x + 16, y + 52, 14, WHITE, 700);
    }
  }
}

const AI_LINES = [
  "วันนี้คุณมีงานที่ต้องทำ 3 รายการ",
  "1. แก้ไขสไลด์นำเสนอ  กำหนดส่งวันนี้",
  "2. รายงานบทที่ 3  กำหนดส่งพรุ่งนี้",
  "3. ตรวจโปสเตอร์ของทีม  รออนุมัติ",
];

function sparkle(c: Ctx, x: number, y: number, r: number, color: string) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.32;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

function drawAI(c: Ctx, t: number) {
  chrome(c, "ai", "ผู้ช่วย AI", "Gemini ช่วยสรุปงาน แชท และสร้าง Checklist");
  rr(c, 40, 160, 944, 450, 18, WHITE);
  rr(c, 560, 190, 400, 56, 18, NAVY);
  tx(c, "สรุปงานที่ต้องทำวันนี้ให้หน่อย", 580, 219, 18, WHITE);
  dot(c, 92, 300, 24, VIOLET);
  sparkle(c, 92, 300, 14, WHITE);
  rr(c, 130, 270, 560, 230, 18, BG);
  const total = AI_LINES.reduce((s, l) => s + l.length, 0);
  const cycle = total + 40;
  let shown = Math.floor((t * 22) % cycle);
  AI_LINES.forEach((line, i) => {
    const n = clamp(shown, 0, line.length);
    shown -= line.length;
    if (n <= 0) return;
    tx(c, line.slice(0, n), 156, 312 + i * 48, i === 0 ? 19 : 18, INK, i === 0 ? 700 : 400);
    if (n < line.length) {
      c.font = `${i === 0 ? 700 : 400} 18px ${FONT}`;
      const w = c.measureText(line.slice(0, n)).width;
      if (Math.sin(t * 10) > 0) c.fillRect(158 + w, 300 + i * 48, 2, 24);
    }
  });
  const chips = ["สร้าง Checklist", "สรุปแชทกลุ่ม", "งานไหนใกล้กำหนด"];
  let x = 130;
  chips.forEach((ch) => {
    x += chip(c, ch, x, 540, NAVY, NAVY_SOFT, 16) + 12;
  });
}

function drawAnnouncements(c: Ctx, t: number) {
  chrome(c, "announcements", "บอร์ดประกาศ", "ประกาศครั้งเดียว ทุกคนเห็น พร้อมนับคนรับทราบ");
  const items: [string, string, string, number, number][] = [
    ["ปักหมุด", "เลื่อนกำหนดส่งรายงานเป็นวันศุกร์", NAVY, 9, 12],
    ["กิจกรรม", "ประชุมสรุปงานประจำเดือน 14:00 น.", VIOLET, 6, 12],
  ];
  items.forEach(([tag, title, col, ack, all], i) => {
    const y = 160 + i * 230;
    rr(c, 40, y, 944, 210, 18, WHITE);
    rr(c, 40, y, 8, 210, 4, col);
    chip(c, tag, 72, y + 36, WHITE, col, 14);
    tx(c, "แอดมิน · วันนี้", 950, y + 36, 15, MUTED, 400, "right");
    tx(c, title, 72, y + 82, 24, INK, 700);
    rr(c, 72, y + 108, 640, 12, 6, LINE);
    rr(c, 72, y + 130, 480, 12, 6, LINE);
    const live = i === 0 ? Math.min(all, ack + Math.floor((t * 0.6) % 4)) : ack;
    tx(c, `รับทราบแล้ว ${live}/${all} คน`, 72, y + 174, 16, MUTED, 700);
    bar(c, 260, y + 169, 300, 10, live / all, GREEN);
    rr(c, 800, y + 154, 150, 40, 20, i === 0 ? GREEN : NAVY);
    tx(c, i === 0 ? "รับทราบแล้ว" : "กดรับทราบ", 875, y + 175, 16, WHITE, 700, "center");
  });
}

function drawGroups(c: Ctx, t: number) {
  chrome(c, "groups", "กลุ่มงานและทีม", "สร้างกลุ่มเอง เชิญเพื่อน และมอบหมายงานรายคน");
  rr(c, 40, 160, 944, 110, 18, WHITE);
  rr(c, 64, 182, 66, 66, 18, "#2563EB");
  tx(c, "D", 97, 216, 32, WHITE, 700, "center");
  tx(c, "DX 210", 150, 200, 24, INK, 700);
  tx(c, "กลุ่มงานวิชา · 6 สมาชิก", 150, 232, 16, MUTED);
  const cols = [VIOLET, GREEN, AMBER, RED, "#2563EB"];
  cols.forEach((col, i) => avatar(c, 760 + i * 34, 215, 22, col, ["ภู", "มา", "ปน", "ฟ้", "เก"][i]));
  rr(c, 40, 288, 944, 322, 18, WHITE);
  const members: [string, string, string, number, string][] = [
    ["ภูมิ", "หัวหน้ากลุ่ม", NAVY, 0.75, VIOLET],
    ["มายด์", "ผู้ประสานงาน", VIOLET, 0.5, GREEN],
    ["ปอนด์", "ฝ่ายออกแบบ", AMBER, 0.9, AMBER],
    ["ฟ้า", "สมาชิก", MUTED, 0.3, RED],
  ];
  members.forEach(([name, role, rc, pct, ac], i) => {
    const y = 330 + i * 70;
    avatar(c, 84, y, 22, ac, name.slice(0, 2));
    tx(c, name, 120, y + 1, 19, INK, 700);
    chip(c, role, 260, y, rc === MUTED ? INK : WHITE, rc === MUTED ? LINE : rc, 14);
    const live = clamp(pct + 0.06 * Math.sin(t * 1.4 + i));
    tx(c, `งาน ${Math.round(live * 6)}/6`, 560, y + 1, 16, MUTED, 700);
    bar(c, 650, y - 5, 290, 10, live, NAVY);
  });
}

export type CardDef = { title: string; draw: (c: Ctx, t: number) => void };

// The first six land in the grid, the last two only appear on the ribbon.
export const CARD_DEFS: CardDef[] = [
  { title: "บอร์ดงาน", draw: drawKanban },
  { title: "แชททีม", draw: drawChat },
  { title: "หน้าแรก Dashboard", draw: drawDashboard },
  { title: "ผู้ช่วย AI", draw: drawAI },
  { title: "คลังไฟล์เอกสาร", draw: drawFiles },
  { title: "ปฏิทินงาน", draw: drawCalendar },
  { title: "บอร์ดประกาศ", draw: drawAnnouncements },
  { title: "กลุ่มงานและทีม", draw: drawGroups },
];
