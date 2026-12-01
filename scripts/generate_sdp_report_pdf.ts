import fs from 'fs';
import path from 'path';
import { PDFDocument, StandardFonts, rgb, PDFFont, PDFPage } from 'pdf-lib';

const TEMPLATE_PATH = path.resolve(
  process.cwd(),
  'public/assets/aistudio/26CS101-SDP_-REPORT_TEMPLATE_fd9fde9b.pdf'
);
const OUTPUT_PATH = path.resolve(
  process.cwd(),
  'public/SmartCampus_26CS101_SDP_Project_Report.pdf'
);

const PROJECT_TITLE =
  'SMARTCAMPUS FACILITY OPS – AI-POWERED CAMPUS MAINTENANCE & INCIDENT DISPATCH SYSTEM';
const PROJECT_TITLE_CASE =
  'SmartCampus Facility Ops – AI-Powered Campus Maintenance & Incident Dispatch System';
const LIVE_URL =
  'https://ais-pre-g3d4tlkva5mbx2es3pcbau-818181728156.asia-southeast1.run.app';

const COLOR_BLACK = rgb(0.08, 0.08, 0.1);
const COLOR_MUTED = rgb(0.32, 0.34, 0.38);
const COLOR_BLUE_HEADER = rgb(0.85, 0.89, 0.96);
const COLOR_BORDER = rgb(0.35, 0.38, 0.42);
const COLOR_ACCENT = rgb(0.05, 0.2, 0.55);
const COLOR_BOX_BG = rgb(0.97, 0.98, 1.0);

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (para.trim() === '') {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let currentLine = '';
    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          // Hard split very long tokens (e.g., URLs)
          let chunk = '';
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, fontSize) <= maxWidth) {
              chunk += ch;
            } else {
              lines.push(chunk);
              chunk = ch;
            }
          }
          currentLine = chunk;
        }
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }
  }
  return lines;
}

class ReportBuilder {
  doc!: PDFDocument;
  fontRegular!: PDFFont;
  fontBold!: PDFFont;
  fontItalic!: PDFFont;
  pageWidth = 595.28; // A4
  pageHeight = 841.89;
  marginX = 62;
  marginTop = 62;
  marginBottom = 56;
  page!: PDFPage;
  y = 0;

  async init() {
    this.doc = await PDFDocument.create();
    this.fontRegular = await this.doc.embedFont(StandardFonts.TimesRoman);
    this.fontBold = await this.doc.embedFont(StandardFonts.TimesRomanBold);
    this.fontItalic = await this.doc.embedFont(StandardFonts.TimesRomanItalic);
  }

  newPage(): PDFPage {
    this.page = this.doc.addPage([this.pageWidth, this.pageHeight]);
    this.y = this.pageHeight - this.marginTop;
    return this.page;
  }

  contentWidth(): number {
    return this.pageWidth - this.marginX * 2;
  }

  ensureSpace(neededHeight: number) {
    if (this.y - neededHeight < this.marginBottom) {
      this.newPage();
    }
  }

  drawCenteredText(
    text: string,
    yPos: number,
    size: number,
    font: PDFFont = this.fontRegular,
    color = COLOR_BLACK
  ) {
    const w = font.widthOfTextAtSize(text, size);
    this.page.drawText(text, {
      x: (this.pageWidth - w) / 2,
      y: yPos,
      size,
      font,
      color,
    });
  }

  drawCenteredWrapped(
    text: string,
    startY: number,
    size: number,
    lineHeight: number,
    maxWidth: number,
    font: PDFFont = this.fontBold,
    color = COLOR_BLACK
  ): number {
    const lines = wrapText(text, font, size, maxWidth);
    let cy = startY;
    for (const line of lines) {
      this.drawCenteredText(line, cy, size, font, color);
      cy -= lineHeight;
    }
    return cy;
  }

  drawSectionTitle(title: string, centered = false) {
    this.ensureSpace(34);
    const size = 13.5;
    if (centered) {
      this.drawCenteredText(title, this.y, size, this.fontBold, COLOR_BLACK);
    } else {
      this.page.drawText(title, {
        x: this.marginX,
        y: this.y,
        size,
        font: this.fontBold,
        color: COLOR_BLACK,
      });
    }
    this.y -= 22;
  }

  drawSubHeading(title: string) {
    this.ensureSpace(26);
    this.page.drawText(title, {
      x: this.marginX,
      y: this.y,
      size: 11.5,
      font: this.fontBold,
      color: COLOR_BLACK,
    });
    this.y -= 17;
  }

  drawMinorLabel(title: string) {
    this.ensureSpace(20);
    this.page.drawText(title, {
      x: this.marginX,
      y: this.y,
      size: 11,
      font: this.fontBold,
      color: COLOR_ACCENT,
    });
    this.y -= 15;
  }

  drawParagraph(
    text: string,
    options?: {
      size?: number;
      lineHeight?: number;
      font?: PDFFont;
      color?: ReturnType<typeof rgb>;
      indent?: number;
      spaceAfter?: number;
    }
  ) {
    const size = options?.size ?? 11;
    const lineHeight = options?.lineHeight ?? 15.5;
    const font = options?.font ?? this.fontRegular;
    const color = options?.color ?? COLOR_BLACK;
    const indent = options?.indent ?? 0;
    const spaceAfter = options?.spaceAfter ?? 8;

    const lines = wrapText(text, font, size, this.contentWidth() - indent);
    for (const line of lines) {
      this.ensureSpace(lineHeight + 4);
      if (line !== '') {
        this.page.drawText(line, {
          x: this.marginX + indent,
          y: this.y,
          size,
          font,
          color,
        });
      }
      this.y -= lineHeight;
    }
    this.y -= spaceAfter;
  }

  drawBullet(boldPrefix: string, bodyText: string, size = 10.8) {
    const lineHeight = 15;
    const bulletIndent = 14;
    const fullText = boldPrefix ? `${boldPrefix} ${bodyText}` : bodyText;
    const maxWidth = this.contentWidth() - bulletIndent;
    const lines = wrapText(fullText, this.fontRegular, size, maxWidth);

    for (let i = 0; i < lines.length; i++) {
      this.ensureSpace(lineHeight + 4);
      const line = lines[i];
      if (i === 0) {
        this.page.drawText('•', {
          x: this.marginX + 3,
          y: this.y,
          size: size + 1,
          font: this.fontBold,
          color: COLOR_BLACK,
        });

        if (boldPrefix && line.startsWith(boldPrefix)) {
          const rest = line.slice(boldPrefix.length);
          this.page.drawText(boldPrefix, {
            x: this.marginX + bulletIndent,
            y: this.y,
            size,
            font: this.fontBold,
            color: COLOR_BLACK,
          });
          const prefixW = this.fontBold.widthOfTextAtSize(boldPrefix, size);
          if (rest) {
            this.page.drawText(rest, {
              x: this.marginX + bulletIndent + prefixW,
              y: this.y,
              size,
              font: this.fontRegular,
              color: COLOR_BLACK,
            });
          }
        } else {
          this.page.drawText(line, {
            x: this.marginX + bulletIndent,
            y: this.y,
            size,
            font: this.fontRegular,
            color: COLOR_BLACK,
          });
        }
      } else {
        this.page.drawText(line, {
          x: this.marginX + bulletIndent,
          y: this.y,
          size,
          font: this.fontRegular,
          color: COLOR_BLACK,
        });
      }
      this.y -= lineHeight;
    }
    this.y -= 3;
  }

  drawTable(
    headers: string[],
    rows: string[][],
    colWidths: number[],
    options?: { fontSize?: number; padX?: number; padY?: number; headerBg?: ReturnType<typeof rgb> }
  ) {
    const fontSize = options?.fontSize ?? 9.8;
    const lineHeight = fontSize + 3.5;
    const padX = options?.padX ?? 6;
    const padY = options?.padY ?? 5;
    const headerBg = options?.headerBg ?? COLOR_BLUE_HEADER;

    const totalWidth = colWidths.reduce((a, b) => a + b, 0);
    const startX = this.marginX;

    const drawRow = (cells: string[], isHeader: boolean) => {
      const font = isHeader ? this.fontBold : this.fontRegular;
      const wrappedCells = cells.map((cell, idx) =>
        wrapText(cell, font, fontSize, colWidths[idx] - padX * 2)
      );
      const maxLines = Math.max(...wrappedCells.map((l) => Math.max(l.length, 1)));
      const rowHeight = maxLines * lineHeight + padY * 2;

      if (this.y - rowHeight < this.marginBottom) {
        this.newPage();
        if (!isHeader) {
          drawRow(headers, true);
        }
      }

      const rowBottomY = this.y - rowHeight;

      if (isHeader) {
        this.page.drawRectangle({
          x: startX,
          y: rowBottomY,
          width: totalWidth,
          height: rowHeight,
          color: headerBg,
        });
      }

      let cx = startX;
      for (let i = 0; i < cells.length; i++) {
        this.page.drawRectangle({
          x: cx,
          y: rowBottomY,
          width: colWidths[i],
          height: rowHeight,
          borderColor: COLOR_BORDER,
          borderWidth: 0.7,
        });

        const lines = wrappedCells[i];
        let textY = this.y - padY - fontSize + 1;
        for (const line of lines) {
          this.page.drawText(line, {
            x: cx + padX,
            y: textY,
            size: fontSize,
            font,
            color: COLOR_BLACK,
          });
          textY -= lineHeight;
        }
        cx += colWidths[i];
      }

      this.y = rowBottomY;
    };

    drawRow(headers, true);
    for (const row of rows) {
      drawRow(row, false);
    }
    this.y -= 12;
  }

  drawScreenshotPlaceholder(figLabel: string, caption: string, boxHeight = 148) {
    this.ensureSpace(boxHeight + 34);
    const w = this.contentWidth();
    const boxBottom = this.y - boxHeight;

    this.page.drawRectangle({
      x: this.marginX,
      y: boxBottom,
      width: w,
      height: boxHeight,
      color: COLOR_BOX_BG,
      borderColor: COLOR_BORDER,
      borderWidth: 0.8,
      borderDashArray: [4, 3],
    });

    this.drawCenteredText(
      `[Insert ${figLabel} screenshot here]`,
      boxBottom + boxHeight / 2 + 4,
      11,
      this.fontItalic,
      COLOR_MUTED
    );
    this.drawCenteredText(
      '(Capture from live app and paste in Word/PDF editor)',
      boxBottom + boxHeight / 2 - 12,
      9,
      this.fontRegular,
      COLOR_MUTED
    );

    this.y = boxBottom - 14;
    this.drawCenteredWrapped(
      `${figLabel}: ${caption}`,
      this.y,
      10,
      13.5,
      w - 20,
      this.fontItalic,
      COLOR_BLACK
    );
    this.y -= 24;
  }
}

async function generateReport() {
  const templateBytes = fs.readFileSync(TEMPLATE_PATH);
  const templateDoc = await PDFDocument.load(templateBytes);
  const origPage1 = templateDoc.getPages()[0];
  const { width: origW, height: origH } = origPage1.getSize();

  const rb = new ReportBuilder();
  await rb.init();

  // Embed the official SKCET college letterhead from Page 1 of the original template
  const headerCropHeight = 132;
  const embeddedHeader = await rb.doc.embedPage(origPage1, {
    left: 0,
    right: origW,
    bottom: origH - headerCropHeight,
    top: origH,
  });

  const drawCollegeHeader = (page: PDFPage) => {
    const scale = rb.pageWidth / origW;
    page.drawPage(embeddedHeader, {
      x: 0,
      y: rb.pageHeight - headerCropHeight * scale,
      width: rb.pageWidth,
      height: headerCropHeight * scale,
    });
  };

  // =========================================================================
  // PAGE 1: COVER PAGE
  // =========================================================================
  rb.newPage();
  drawCollegeHeader(rb.page);

  let y = rb.pageHeight - 178;
  rb.drawCenteredText(
    'DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING',
    y,
    12.5,
    rb.fontBold
  );
  y -= 44;
  rb.drawCenteredText('PROJECT REPORT', y, 13.5, rb.fontBold);
  y -= 24;
  rb.drawCenteredText('on', y, 12, rb.fontRegular);
  y -= 26;
  y = rb.drawCenteredWrapped(
    `"${PROJECT_TITLE}"`,
    y,
    13.5,
    20,
    rb.pageWidth - 110,
    rb.fontBold,
    COLOR_ACCENT
  );

  y -= 30;
  rb.drawCenteredText(
    'Submitted in partial fulfilment of the requirements for the course',
    y,
    11.5,
    rb.fontRegular
  );
  y -= 22;
  rb.drawCenteredText(
    '26CS101 – SOFTWARE DEVELOPMENT PRACTICES',
    y,
    12.5,
    rb.fontBold
  );

  y -= 48;
  rb.drawCenteredText('Submitted by', y, 11.5, rb.fontBold);
  y -= 16;

  // Cover page team table (matching original layout)
  const tblX = 140;
  const col1W = 135;
  const col2W = 195;
  const drawCoverRow = (label: string, valueLines: string[], rowH: number) => {
    const bottomY = y - rowH;
    rb.page.drawRectangle({
      x: tblX,
      y: bottomY,
      width: col1W,
      height: rowH,
      borderColor: COLOR_BLACK,
      borderWidth: 0.75,
    });
    rb.page.drawRectangle({
      x: tblX + col1W,
      y: bottomY,
      width: col2W,
      height: rowH,
      borderColor: COLOR_BLACK,
      borderWidth: 0.75,
    });

    rb.page.drawText(label, {
      x: tblX + 8,
      y: bottomY + rowH / 2 - 4,
      size: 11,
      font: rb.fontBold,
      color: COLOR_BLACK,
    });

    let ly = y - 16;
    for (const vl of valueLines) {
      rb.page.drawText(vl, {
        x: tblX + col1W + 8,
        y: ly,
        size: 11,
        font: rb.fontRegular,
        color: COLOR_BLACK,
      });
      ly -= 16;
    }
    y = bottomY;
  };

  drawCoverRow(
    'Team Members',
    [
      '1. [Name – Register Number]',
      '2. [Name – Register Number]',
      '3. [Name – Register Number]',
      '4. [Name – Register Number]',
    ],
    80
  );
  drawCoverRow('Class / Section', ['[I Year CSE – Section]'], 26);
  drawCoverRow('Academic Year', ['2026–2027 ODD'], 26);

  rb.drawCenteredText('OCTOBER / NOVEMBER 2026', 120, 12, rb.fontBold);

  // =========================================================================
  // PAGE 2: BONAFIDE CERTIFICATE
  // =========================================================================
  rb.newPage();
  drawCollegeHeader(rb.page);

  y = rb.pageHeight - 178;
  rb.drawCenteredText(
    'DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING',
    y,
    12.5,
    rb.fontBold
  );
  y -= 42;
  rb.drawCenteredText('BONAFIDE CERTIFICATE', y, 13, rb.fontBold);
  y -= 42;

  rb.y = y;
  rb.drawParagraph(
    `This is to certify that the project report entitled "${PROJECT_TITLE_CASE}" is the bonafide work carried out by the following students of Department of Computer Science and Engineering, Sri Krishna College of Engineering and Technology, during the academic year 2026–2027, as part of the course 26CS101 – Software Development Practices.`,
    { size: 11.5, lineHeight: 19, spaceAfter: 24 }
  );

  // Team members box matching original page 2
  const bTblX = rb.marginX;
  const bCol1W = 225;
  const bCol2W = rb.contentWidth() - bCol1W;
  const bRowH = 86;
  const bBottomY = rb.y - bRowH;
  rb.page.drawRectangle({
    x: bTblX,
    y: bBottomY,
    width: bCol1W,
    height: bRowH,
    borderColor: COLOR_BLACK,
    borderWidth: 0.75,
  });
  rb.page.drawRectangle({
    x: bTblX + bCol1W,
    y: bBottomY,
    width: bCol2W,
    height: bRowH,
    borderColor: COLOR_BLACK,
    borderWidth: 0.75,
  });
  rb.page.drawText('Team Members', {
    x: bTblX + 10,
    y: bBottomY + bRowH / 2 - 4,
    size: 11.5,
    font: rb.fontBold,
    color: COLOR_BLACK,
  });
  const bMembers = [
    '1. [Name – Register Number]',
    '2. [Name – Register Number]',
    '3. [Name – Register Number]',
    '4. [Name – Register Number]',
  ];
  let bly = rb.y - 18;
  for (const m of bMembers) {
    rb.page.drawText(m, {
      x: bTblX + bCol1W + 10,
      y: bly,
      size: 11,
      font: rb.fontRegular,
      color: COLOR_BLACK,
    });
    bly -= 17;
  }

  // Signature lines
  const sigY = 235;
  rb.page.drawLine({
    start: { x: rb.marginX, y: sigY + 18 },
    end: { x: rb.marginX + 160, y: sigY + 18 },
    thickness: 0.9,
    color: COLOR_BLACK,
  });
  rb.page.drawText('Course Faculty', {
    x: rb.marginX,
    y: sigY,
    size: 11.5,
    font: rb.fontBold,
    color: COLOR_BLACK,
  });
  rb.page.drawText('(Dr. Priya A)', {
    x: rb.marginX,
    y: sigY - 18,
    size: 11,
    font: rb.fontRegular,
    color: COLOR_BLACK,
  });

  const rightSigX = rb.pageWidth - rb.marginX - 165;
  rb.page.drawLine({
    start: { x: rightSigX, y: sigY + 18 },
    end: { x: rightSigX + 165, y: sigY + 18 },
    thickness: 0.9,
    color: COLOR_BLACK,
  });
  rb.page.drawText('Head of the Department', {
    x: rightSigX,
    y: sigY,
    size: 11.5,
    font: rb.fontBold,
    color: COLOR_BLACK,
  });
  rb.page.drawText('(Dr. M. Udhayamoorthi)', {
    x: rightSigX,
    y: sigY - 18,
    size: 11,
    font: rb.fontRegular,
    color: COLOR_BLACK,
  });

  // =========================================================================
  // PAGE 3: ABSTRACT
  // =========================================================================
  rb.newPage();
  rb.drawSectionTitle('ABSTRACT', true);
  rb.y -= 8;

  rb.drawParagraph(
    'Educational campuses routinely experience delays in reporting, dispatching, and resolving facility maintenance issues such as electrical failures, Wi-Fi disruptions, plumbing leaks, and classroom equipment faults. Conventional paper logbooks, verbal requests, and scattered emails lack transparency, generate duplicate reports, and make Service Level Agreement (SLA) monitoring impractical.',
    { size: 11.5, lineHeight: 18, spaceAfter: 10 }
  );
  rb.drawParagraph(
    'SmartCampus Facility Ops is a full-stack web application built to modernize and automate campus maintenance operations through strictly role-segregated Student and Administrator portals. Students submit maintenance tickets via text, voice transcription, photo/video evidence, or a live camera QR code facility asset scanner. An integrated AI engine automatically categorizes incidents, detects duplicate reports, assigns urgency levels, and routes work orders to the responsible campus department with binding SLA windows. Students track repairs through a real-time 4-stage resolution stepper, explore an interactive 3D Campus Twin and Google Map, and submit 5-star post-resolution ratings. Administrators gain a command console featuring work-order management, CSV report export, automatic SLA escalation, AI recurring-problem analytics, IoT asset health tracking, and live campus notice broadcasts.',
    { size: 11.5, lineHeight: 18, spaceAfter: 10 }
  );
  rb.drawParagraph(
    'Developed with React, TypeScript, Tailwind CSS, Express.js, Firebase Authentication, Cloud Firestore, Google Gemini AI, Google Maps Platform, and Three.js, the platform accelerates incident triage, strengthens accountability, and enables proactive preventive maintenance across campus.',
    { size: 11.5, lineHeight: 18, spaceAfter: 18 }
  );

  rb.drawSubHeading('Keywords');
  rb.drawParagraph(
    'Smart Campus, Facility Management, AI Incident Triage, SLA Auto-Escalation, Cloud Firestore, 3D Digital Twin',
    { size: 11, font: rb.fontItalic, color: COLOR_ACCENT, spaceAfter: 10 }
  );

  // =========================================================================
  // PAGE 4: 1. INTRODUCTION
  // =========================================================================
  rb.newPage();
  rb.drawSectionTitle('1. INTRODUCTION');

  rb.drawSubHeading('1.1 Project Overview');
  rb.drawMinorLabel('Project Description');
  rb.drawParagraph(
    'SmartCampus Facility Ops is a role-based campus maintenance and incident dispatch web platform built for colleges and universities. Students use the Student Portal to report classroom, hostel, laboratory, electrical, plumbing, and network issues with multimedia evidence and monitor live repair progress. Campus facility managers, Heads of Department (HODs), and field technicians use the Admin Command Console to triage work orders, monitor SLA deadlines, visualize campus-wide failure hotspots on a 3D Campus Twin and Google Map, and broadcast live maintenance notices. It replaces slow manual complaint registers with a transparent, automated digital operations workflow.',
    { size: 10.4, lineHeight: 14, spaceAfter: 6 }
  );

  rb.drawSubHeading('1.2 Problem Identification');
  rb.drawMinorLabel('Problem Statement');
  rb.drawParagraph(
    'In most college campuses, infrastructure complaints are logged in physical registers, scattered messaging groups, or manual phone calls. This results in misplaced complaints, slow forwarding to the wrong maintenance wing, repeated duplicate reports for the same faulty asset, zero visibility for students into repair status, and a lack of structured data to identify recurring equipment failures before they disrupt academic schedules.',
    { size: 10.4, lineHeight: 14, spaceAfter: 6 }
  );

  rb.drawMinorLabel('Target Users');
  rb.drawBullet(
    'Students & Hostel Residents:',
    'Report facility defects, scan equipment QR asset tags, track real-time repair stages, view campus notices, and rate completed service.',
    10.3
  );
  rb.drawBullet(
    'Campus Facility Administrators & Dispatchers:',
    'Manage incoming work orders, assign field technicians, export CSV reports, monitor overdue SLAs, and publish campus-wide maintenance announcements.',
    10.3
  );
  rb.drawBullet(
    'Department Heads (HODs) & Maintenance Technicians:',
    'Receive auto-routed department work orders, respond to SLA-breached escalations, and post verified repair notes.',
    10.3
  );
  rb.y -= 3;

  rb.drawSubHeading('1.3 Objectives and Scope');
  rb.drawMinorLabel('Objectives');
  rb.drawBullet(
    '1.',
    'Provide a fast, responsive Student Portal to file maintenance issues using text, photo/video evidence, voice input, and camera QR asset tag scanning.',
    10.3
  );
  rb.drawBullet(
    '2.',
    'Automate issue categorization, description enhancement, duplicate detection, urgency scoring, and department routing with SLA timers using AI.',
    10.3
  );
  rb.drawBullet(
    '3.',
    'Deliver transparent ticket tracking via a live 4-stage resolution stepper, activity logs, instant notifications, and 5-star post-resolution ratings.',
    10.3
  );
  rb.drawBullet(
    '4.',
    'Equip administrators with a unified console offering SLA auto-escalation, predictive recurring-problem analytics, IoT asset health logs, CSV export, and 3D Campus Twin + Google Maps visualization.',
    10.3
  );
  rb.drawBullet(
    '5.',
    'Enforce strict Student/Admin role segregation and real-time cloud persistence using Firebase Authentication and Cloud Firestore.',
    10.3
  );
  rb.y -= 2;

  rb.drawMinorLabel('Scope');
  rb.drawParagraph(
    'Included in Current Version: Role-segregated Portal Gateway, Student/Admin Google Firebase Auth login, Express Complaint Form with AI assistant/categorizer/rephraser, jsQR camera scanner, live duplicate detector, 4-stage Issue Tracker, 5-star rating persistence, Admin Work Orders with CSV export, Broadcast Campus Notice modal, Automatic SLA Escalation Engine, Recurring Problem Analytics, Campus Asset Registry, Interactive Google Maps with Maps Grounding, 2D Heatmap, Three.js 3D Campus Twin, Light/Dark theme mode, and an AI Helpdesk Chatbot.',
    { size: 10.2, lineHeight: 13.8, spaceAfter: 5 }
  );
  rb.drawParagraph(
    'Limitations: Live SMS/email telecom dispatch and physical hardware IoT sensor streams are currently simulated in software; full physical campus rollout requires institutional SMS gateway and sensor hardware integration.',
    { size: 10.2, lineHeight: 13.8, spaceAfter: 4 }
  );

  // =========================================================================
  // PAGE 5: 2. AGILE SOFTWARE DEVELOPMENT (2.1 - 2.3)
  // =========================================================================
  rb.newPage();
  rb.drawSectionTitle('2. AGILE SOFTWARE DEVELOPMENT');

  rb.drawSubHeading('2.1 Agile Approach');
  rb.drawMinorLabel('Agile Approach Followed');
  rb.drawParagraph(
    'The team adopted an iterative Scrum-based Agile workflow, dividing the application into four focused development sprints: (1) Sprint 1 built the Portal Gateway, Student/Admin authentication, and core complaint submission/tracking screens; (2) Sprint 2 integrated the Express REST backend, Gemini AI triage/rephrasing/voice assistant, jsQR scanner, duplicate detection, and department SLA routing; (3) Sprint 3 added Firebase Auth & Cloud Firestore persistence, the Admin Command Console (SLA auto-escalation, recurring analytics, asset registry, CSV export, broadcast notices), Google Maps Platform, and the Three.js 3D Campus Twin; (4) Sprint 4 completed integration testing, dark-mode polish, error handling, and deployment.'
  );

  rb.drawMinorLabel('Agile Values / Principles Applied');
  rb.drawBullet(
    'Working Software Over Comprehensive Documentation:',
    'Each sprint produced a live, build-verified, interactive prototype tested end-to-end before adding new modules.'
  );
  rb.drawBullet(
    'Responding to Change Over Following a Plan:',
    'Testing feedback—including resolving a Firestore timeout, adding a 3D Campus Twin, and defaulting to a clean blank complaint form—was incorporated smoothly without disrupting core flows.'
  );
  rb.drawBullet(
    'Frequent Feedback & Team Collaboration:',
    'Continuous reviews across Student and Admin journeys ensured intuitive UX, clear SLA visibility, and accurate data syncing.'
  );
  rb.y -= 4;

  rb.drawSubHeading('2.2 Scrum Roles');
  const w = rb.contentWidth();
  rb.drawTable(
    ['Scrum Role', 'Team Member', 'Responsibility in This Project'],
    [
      [
        'Product Owner',
        '[Name]',
        'Defined campus problem scope, prioritized the product backlog, and validated student and admin user stories.',
      ],
      [
        'Scrum Master',
        '[Name]',
        'Planned sprints, tracked daily task progress, cleared technical blockers, and coordinated reviews and retrospectives.',
      ],
      [
        'Development Team',
        '[Names]',
        'Built React/Tailwind UI, Express & Gemini AI APIs, Firebase Firestore sync, Google Maps, 3D Campus Twin, and QA testing.',
      ],
    ],
    [105, 110, w - 215],
    { fontSize: 9.5 }
  );
  rb.drawParagraph(
    'Note: In our 4-member student team, the Product Owner and Scrum Master also shared hands-on development and testing duties alongside the Development Team.',
    { size: 9.8, font: rb.fontItalic, color: COLOR_MUTED, spaceAfter: 10 }
  );

  rb.drawSubHeading('2.3 Product Backlog and User Stories');
  rb.drawTable(
    ['Backlog Item / Feature', 'Priority', 'User Story', 'Status'],
    [
      [
        'Role-Based Student & Admin Authentication',
        'High',
        'As a student or admin, I want separate login portals with role guards so unauthorized users cannot access admin controls.',
        'Completed',
      ],
      [
        'Express Reporting with AI & QR Scanner',
        'High',
        'As a student, I want to scan an equipment QR tag or describe a fault with photo/voice so category and location auto-fill.',
        'Completed',
      ],
      [
        'Duplicate Detection & SLA Auto-Routing',
        'High',
        'As a student, I want alerts for existing open tickets and automatic routing of new tickets to the right department HOD.',
        'Completed',
      ],
      [
        'Live Resolution Tracker & 5-Star Rating',
        'High',
        'As a student, I want to track repair stages, read technician notes, and submit a 5-star rating after resolution.',
        'Completed',
      ],
      [
        'Admin Dispatch, CSV Export & Notices',
        'High',
        'As an admin, I want to filter work orders, assign staff, export CSV reports, and broadcast live campus notices.',
        'Completed',
      ],
      [
        'SLA Auto-Escalation & AI Analytics',
        'Medium',
        'As a supervisor, I want overdue tickets auto-escalated and repeat failure clusters analyzed for preventive maintenance.',
        'Completed',
      ],
      [
        'Google Maps, Heatmap & 3D Campus Twin',
        'Medium',
        'As a user, I want to inspect campus blocks in 3D and on Google Maps to locate hotspots and file building-specific tickets.',
        'Completed',
      ],
      [
        'Dark/Light Theme & Cloud Firestore Sync',
        'Low',
        'As a user, I want light/dark mode support and real-time cloud synchronization across devices.',
        'Completed',
      ],
    ],
    [118, 52, w - 230, 60],
    { fontSize: 9.2 }
  );

  // =========================================================================
  // PAGE 6: 2.4 - 2.7 SPRINT PLANNING, REVIEW, RETROSPECTIVE, PROGRESS
  // =========================================================================
  rb.newPage();
  rb.drawSubHeading('2.4 Sprint Planning and Sprint Backlog');
  rb.drawMinorLabel('Sprint Goal');
  rb.drawParagraph(
    'Deliver a complete, end-to-end campus facility operations application connecting Student incident reporting (with AI triage, camera QR asset scanning, and duplicate detection) to the Admin Command Console (with work-order updates, SLA auto-escalation, recurring analytics, CSV export, live campus notice broadcasting, 3D Campus Twin, Google Maps, and real-time Cloud Firestore persistence).'
  );

  rb.drawSubHeading('2.5 Sprint Review and Feedback');
  rb.drawMinorLabel('Review');
  rb.drawParagraph(
    'At the end of the final sprint, the team demonstrated the complete Student and Admin workflows live: scanning a facility QR tag, refining a complaint with Gemini AI, triggering duplicate detection, tracking ticket updates in real time, inspecting severity beacons inside the Three.js 3D Campus Twin, rating a resolved issue, running the SLA Auto-Escalation Engine, exporting filtered work orders to CSV, and publishing a live notice broadcast. Review feedback highlighted improving dark-mode contrast, starting the report form clean by default with a 1-click sample-fill option, and resolving a Cloud Firestore 10-second timeout—all of which were fixed and verified.'
  );

  rb.drawSubHeading('2.6 Retrospective');
  rb.drawMinorLabel('What Went Well?');
  rb.drawBullet(
    'Modular Component Architecture:',
    'Separating Student Portal, Admin Console, AI backend endpoints, Firestore service, and 3D Map views allowed smooth parallel progress without merge conflicts.'
  );
  rb.drawBullet(
    'Resilient Offline-First Cloud Sync:',
    'Pairing Cloud Firestore with local cache persistence kept the interface fast and reliable during both demo and authenticated cloud sessions.'
  );

  rb.drawMinorLabel('What Can Be Improved?');
  rb.drawBullet(
    'Earlier Cloud Service Integration Testing:',
    'Debugging Firestore SDK transport settings and API quotas took extra time late in the cycle; testing cloud integrations in Sprint 1 will accelerate future projects.'
  );
  rb.drawBullet(
    'Automated Regression Testing:',
    'Adding automated end-to-end test scripts alongside TypeScript type checks and manual verification would further strengthen release confidence.'
  );
  rb.y -= 6;

  rb.drawSubHeading('2.7 Sprint Progress / Burndown Table');
  rb.drawTable(
    ['Sprint', 'Planned', 'Completed', 'Remaining', 'Key Deliverable Reached'],
    [
      ['Sprint 1', '6', '6', '0', 'Portal Gateway, Auth Screens & Core Student Ticketing'],
      ['Sprint 2', '6', '6', '0', 'Express API, Gemini AI Triage, QR Scanner & SLA Routing'],
      ['Sprint 3', '6', '6', '0', 'Admin Console, Firestore Sync, Google Maps & 3D Twin'],
      ['Sprint 4', '4', '4', '0', 'Firestore Fix, Rating Persistence, CSV/Notices & Final QA'],
    ],
    [56, 56, 66, 66, w - 244],
    { fontSize: 9.5 }
  );

  // =========================================================================
  // PAGE 7: 3. DESIGN AND DEVELOPMENT
  // =========================================================================
  rb.newPage();
  rb.drawSectionTitle('3. DESIGN AND DEVELOPMENT');

  rb.drawSubHeading('3.1 Application Pages and Features');
  rb.drawTable(
    ['Page / Feature', 'Purpose'],
    [
      [
        'Portal Selection Gateway',
        'Entry screen allowing users to securely choose between the Student Portal and the Campus Facilities Admin Console.',
      ],
      [
        'Student & Admin Login Pages',
        'Role-segregated login screens supporting institutional credentials and Google Sign-In powered by Firebase Authentication.',
      ],
      [
        'Student Dashboard',
        'Shows live campus broadcast notices, active/resolved ticket KPIs, quick category tiles, recent tickets, and a 3D Twin & Map shortcut.',
      ],
      [
        'File a Complaint (Report Form)',
        'Express ticket intake featuring Gemini AI categorization & rephrasing, jsQR camera scanner, multimedia capture, duplicate detection, and live SLA auto-routing preview.',
      ],
      [
        'My Issues & Live Issue Details',
        'Filterable ticket list and detailed tracker with a 4-stage resolution stepper, technician notes, activity log, evidence zoom, and 5-star satisfaction feedback.',
      ],
      [
        'Campus Map & 3D Campus Twin',
        'Interactive Three.js 3D campus model with cutaway roofs and severity beacons, Google Maps Platform markers with Maps Grounding, and a 2D incident heatmap.',
      ],
      [
        'Alerts & Notices Screen',
        'Real-time notification center displaying ticket status updates, resolution alerts, and live campus maintenance notices with read/clear actions.',
      ],
      [
        'Facility Admin Command Console',
        'Operations dashboard with KPI metrics, Work Orders table, Ticket Management modal, CSV export, Broadcast Notice publisher, Delayed SLA monitor, AI Recurring Analytics, Assets & IoT Registry, and HOD Directory.',
      ],
    ],
    [155, w - 155],
    { fontSize: 9.4 }
  );

  rb.drawSubHeading('3.2 Screenshots of the Application');
  rb.drawScreenshotPlaceholder(
    'Figure 3.1',
    'SmartCampus Portal Gateway and Student Dashboard showing live notices, ticket metrics, and quick categories.',
    120
  );
  rb.drawScreenshotPlaceholder(
    'Figure 3.2',
    'Express Complaint Form with Camera QR Tag Scanner, AI Triage Detection, and Auto-Routing SLA Preview.',
    120
  );
  rb.drawScreenshotPlaceholder(
    'Figure 3.3',
    'Interactive 3D Campus Twin & Google Maps Platform view with live incident severity beacons.',
    120
  );
  rb.drawScreenshotPlaceholder(
    'Figure 3.4',
    'Campus Facilities Admin Command Console displaying Work Orders, Delayed SLA Monitor, and AI Recurring Analytics.',
    120
  );

  // =========================================================================
  // PAGE 8: 4. TEAM CONTRIBUTIONS & 5. LEARNING OUTCOMES AND CONCLUSION
  // =========================================================================
  rb.newPage();
  rb.drawSectionTitle('4. TEAM CONTRIBUTIONS');
  rb.drawTable(
    ['Student Name / Register Number', 'Work Assigned', 'Work Completed / Contribution'],
    [
      [
        '[Member 1 – Reg No]',
        'Frontend UI & Student Portal',
        'Designed Portal Gateway, Student Dashboard, My Issues, Live Resolution Tracker, and Light/Dark theme system.',
      ],
      [
        '[Member 2 – Reg No]',
        'Complaint Form, QR Scanner & AI APIs',
        'Built Express Report Form, jsQR camera tag scanner, duplicate detection, and Express + Gemini AI triage/chat endpoints.',
      ],
      [
        '[Member 3 – Reg No]',
        'Admin Console, SLA Engine & Analytics',
        'Implemented Admin Dashboard, Work Order modal, CSV export, Broadcast Notice modal, SLA auto-escalation, and Asset Registry.',
      ],
      [
        '[Member 4 – Reg No]',
        'Cloud Firestore, Google Maps & 3D Twin',
        'Configured Firebase Auth & Cloud Firestore real-time sync, Google Maps Platform markers, Three.js 3D Campus Twin, and QA.',
      ],
    ],
    [125, 130, w - 255],
    { fontSize: 9.4 }
  );

  rb.y -= 6;
  rb.drawSectionTitle('5. LEARNING OUTCOMES AND CONCLUSION');

  rb.drawSubHeading('5.1 Learning Outcomes');
  rb.drawBullet(
    'Problem Analysis & System Design:',
    'Modeled real-world campus facility workflows into structured schemas, role-based access rules, and SLA escalation algorithms.'
  );
  rb.drawBullet(
    'Agile / Scrum Software Development:',
    'Applied sprint planning, prioritized product backlogs, user stories, sprint reviews, and team retrospectives.'
  );
  rb.drawBullet(
    'Modern Web Development:',
    'Mastered semantic HTML5, responsive CSS3, Tailwind CSS, JavaScript/TypeScript, and modular React hooks.'
  );
  rb.drawBullet(
    'Full-Stack, Cloud & AI Engineering:',
    'Built Express REST APIs, integrated Firebase Authentication and Cloud Firestore, Google Gemini AI, Google Maps Platform, and Three.js 3D graphics.'
  );
  rb.drawBullet(
    'Debugging & Quality Assurance:',
    'Resolved real production bugs including Firestore connection handling, TypeScript type checking, and dark-mode CSS compatibility.'
  );
  rb.y -= 4;

  rb.drawSubHeading('5.2 Conclusion');
  rb.drawParagraph(
    'SmartCampus Facility Ops successfully transforms slow, manual campus maintenance handling into an intelligent, real-time digital operations platform. By uniting express AI-assisted complaint reporting, QR asset tagging, automated department SLA routing, interactive 3D and map visualization, and live cloud synchronization across Student and Admin portals, the system improves accountability and accelerates campus repairs. Overall, the project delivered a practical, end-to-end software engineering experience from Agile planning through full-stack deployment.'
  );

  rb.drawSubHeading('5.3 Future Enhancements');
  rb.drawBullet(
    '1. Native Push, SMS & WhatsApp Notifications:',
    'Integrate Firebase Cloud Messaging (FCM) and institutional SMS gateways so technicians and students receive real-time alerts even when offline.'
  );
  rb.drawBullet(
    '2. Live Hardware IoT Sensor Telemetry:',
    'Connect physical campus smart meters, HVAC temperature sensors, and network controllers to automatically generate preventive work orders before equipment failure.'
  );

  // =========================================================================
  // PAGE 9: REFERENCES AND PROJECT LINKS
  // =========================================================================
  rb.newPage();
  rb.drawSectionTitle('REFERENCES AND PROJECT LINKS');

  rb.drawSubHeading('References');
  const refs = [
    ['1. React Official Documentation', 'https://react.dev/'],
    ['2. TypeScript Documentation', 'https://www.typescriptlang.org/docs/'],
    ['3. Tailwind CSS Documentation', 'https://tailwindcss.com/docs'],
    ['4. Firebase Auth & Cloud Firestore Docs', 'https://firebase.google.com/docs/firestore'],
    ['5. Google Gemini API (@google/genai) Docs', 'https://ai.google.dev/gemini-api/docs'],
    ['6. Google Maps Platform Documentation', 'https://developers.google.com/maps/documentation'],
    ['7. Three.js 3D WebGL Documentation', 'https://threejs.org/docs/'],
    ['8. Express.js Web Framework Docs', 'https://expressjs.com/'],
  ];

  for (const [title, url] of refs) {
    rb.drawParagraph(`${title}  –  ${url}`, {
      size: 10.8,
      lineHeight: 15.5,
      spaceAfter: 5,
    });
  }

  rb.y -= 10;
  rb.drawSubHeading('GitHub Repository');
  rb.drawParagraph('[Paste your GitHub repository URL here, if available]', {
    size: 11,
    font: rb.fontItalic,
    color: COLOR_MUTED,
    spaceAfter: 14,
  });

  rb.drawSubHeading('Live Project URL');
  rb.drawParagraph(LIVE_URL, {
    size: 10.5,
    font: rb.fontRegular,
    color: COLOR_ACCENT,
    spaceAfter: 14,
  });

  // Add subtle page numbers starting from Page 3 (Abstract onward)
  const pages = rb.doc.getPages();
  for (let i = 2; i < pages.length; i++) {
    const p = pages[i];
    const numStr = `${i + 1}`;
    const numW = rb.fontRegular.widthOfTextAtSize(numStr, 10);
    p.drawText(numStr, {
      x: (rb.pageWidth - numW) / 2,
      y: 26,
      size: 10,
      font: rb.fontRegular,
      color: COLOR_MUTED,
    });
  }

  const pdfBytes = await rb.doc.save();
  fs.writeFileSync(OUTPUT_PATH, pdfBytes);
  console.log(`Generated ${OUTPUT_PATH} (${pages.length} pages, ${pdfBytes.length} bytes)`);
}

generateReport().catch((err) => {
  console.error('Failed to generate report PDF:', err);
  process.exit(1);
});
