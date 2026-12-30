import {
  DEFAULT_TABLE_SCORECARD_TARGETS,
  evaluateTableCellStatus,
  isSummaryOrTotalRow,
  parseNumericValue,
  TableScorecardTargets
} from './leaderVaultStorage';

export interface TableImageExportOptions {
  title: string;
  subtitle: string;
  badgeText?: string;
  columns: Array<{
    colIndex: number;
    displayLabel: string;
    role: 'agent' | 'date' | 'kpi';
  }>;
  rows: string[][];
  avgRow?: Record<number, string>;
  maxRows?: number;
  theme?: 'scorecard' | 'dark';
  targets?: TableScorecardTargets;
  totalFooterLabel?: string;
}

function formatScorecardCellDisplay(label: string, rawCell: string): string {
  const trimmed = (rawCell ?? '').trim();
  if (!trimmed || trimmed === '--' || trimmed === '-') return '—';
  const h = label.toLowerCase();
  if (h.includes('answered') && !h.includes('aht') && !h.includes('rate') && !h.includes('%')) {
    const n = parseNumericValue(trimmed);
    if (n !== null && !trimmed.includes(',') && Math.abs(n) >= 1000) {
      return Math.round(n).toLocaleString('en-US');
    }
  }
  if (h.includes('aht')) {
    const n = parseNumericValue(trimmed);
    if (n !== null && !trimmed.includes(':') && !trimmed.includes(',') && Math.abs(n) >= 1000) {
      return Math.round(n).toLocaleString('en-US');
    }
  }
  return trimmed;
}

export async function renderLeaderTableToPngBlob(
  options: TableImageExportOptions
): Promise<{ blob: Blob; dataUrl: string; renderedRows: number; totalRows: number }> {
  const {
    title,
    subtitle,
    badgeText = 'Leader Scorecard Share Card',
    columns,
    rows,
    avgRow,
    maxRows = 120,
    theme = 'dark',
    targets = DEFAULT_TABLE_SCORECARD_TARGETS,
    totalFooterLabel = 'Total'
  } = options;

  if (theme === 'scorecard') {
    return renderLightScorecardPng({
      title,
      subtitle,
      columns,
      rows,
      avgRow,
      maxRows,
      targets,
      totalFooterLabel
    });
  }

  const totalRows = rows.length;
  const visibleRows = rows.slice(0, maxRows);
  const scale = 2;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context.');
  }

  const fontSansBold = '700 12px "Inter", "Segoe UI", system-ui, -apple-system, sans-serif';
  const fontSans = '500 12px "Inter", "Segoe UI", system-ui, -apple-system, sans-serif';
  const fontMono = '500 12px "JetBrains Mono", "Consolas", "Courier New", monospace';
  const fontMonoBold = '700 12px "JetBrains Mono", "Consolas", "Courier New", monospace';
  const fontTitle = '700 16px "Inter", "Segoe UI", system-ui, -apple-system, sans-serif';
  const fontSubtitle = '500 11px "Inter", "Segoe UI", system-ui, -apple-system, sans-serif';

  // Measure column widths cleanly so nothing truncates
  const padX = 20;
  const indexColWidth = 46;
  const colWidths = columns.map(col => {
    ctx.font = fontSansBold;
    let maxW = ctx.measureText(col.displayLabel).width;

    for (const row of visibleRows) {
      const cell = (row[col.colIndex] ?? '--').trim() || '--';
      ctx.font = col.role === 'agent' ? fontSansBold : fontMono;
      const w = ctx.measureText(cell).width;
      if (w > maxW) maxW = w;
    }

    if (avgRow && avgRow[col.colIndex]) {
      ctx.font = fontMonoBold;
      const avgW = ctx.measureText(avgRow[col.colIndex]).width;
      if (avgW > maxW) maxW = avgW;
    }

    return Math.ceil(maxW + padX);
  });

  // Determine numeric alignment per column
  const colIsNumeric = columns.map(col => {
    if (col.role === 'agent' || col.role === 'date') return false;
    let numCount = 0;
    let nonEmpty = 0;
    for (const row of visibleRows.slice(0, 30)) {
      const val = (row[col.colIndex] ?? '').trim();
      if (!val || val === '--' || val === '-') continue;
      nonEmpty++;
      if (parseNumericValue(val) !== null || /^\d+:\d{1,2}/.test(val)) {
        numCount++;
      }
    }
    return nonEmpty > 0 && numCount / nonEmpty >= 0.6;
  });

  const outerPad = 20;
  const headerBarHeight = 64;
  const tableHeaderHeight = 36;
  const rowHeight = 32;
  const avgHeight = avgRow ? 36 : 0;
  const footerHeight = 30;

  const tableWidth = Math.max(
    680,
    indexColWidth + colWidths.reduce((sum, w) => sum + w, 0)
  );
  const cardWidth = tableWidth;
  const cardHeight =
    headerBarHeight +
    tableHeaderHeight +
    Math.max(1, visibleRows.length) * rowHeight +
    avgHeight +
    footerHeight;

  const totalWidth = cardWidth + outerPad * 2;
  const totalHeight = cardHeight + outerPad * 2;

  canvas.width = totalWidth * scale;
  canvas.height = totalHeight * scale;
  ctx.scale(scale, scale);

  // Outer canvas background
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, totalWidth, totalHeight);

  // Main rounded card
  const drawRoundedRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  const cardX = outerPad;
  const cardY = outerPad;

  drawRoundedRect(cardX, cardY, cardWidth, cardHeight, 14);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#334155';
  ctx.stroke();

  ctx.save();
  drawRoundedRect(cardX, cardY, cardWidth, cardHeight, 14);
  ctx.clip();

  // Top Banner Header
  const headerGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardWidth, cardY);
  headerGrad.addColorStop(0, '#0f172a');
  headerGrad.addColorStop(0.5, '#1e1b4b');
  headerGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(cardX, cardY, cardWidth, headerBarHeight);

  ctx.fillStyle = '#334155';
  ctx.fillRect(cardX, cardY + headerBarHeight - 1, cardWidth, 1);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = fontTitle;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, cardX + 18, cardY + 24);

  ctx.font = fontSubtitle;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(subtitle, cardX + 18, cardY + 45);

  // Right-side pill badge
  ctx.font = '700 11px "Inter", "Segoe UI", system-ui, sans-serif';
  const badgeW = ctx.measureText(badgeText).width + 20;
  const badgeH = 24;
  const badgeX = cardX + cardWidth - badgeW - 18;
  const badgeY = cardY + (headerBarHeight - badgeH) / 2;
  drawRoundedRect(badgeX, badgeY, badgeW, badgeH, 6);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#6ee7b7';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.5);

  // Table Header Row
  const thY = cardY + headerBarHeight;
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(cardX, thY, cardWidth, tableHeaderHeight);
  ctx.fillStyle = '#334155';
  ctx.fillRect(cardX, thY + tableHeaderHeight - 1, cardWidth, 1);

  let curX = cardX;
  ctx.font = fontMonoBold;
  ctx.fillStyle = '#64748b';
  ctx.textAlign = 'center';
  ctx.fillText('#', curX + indexColWidth / 2, thY + tableHeaderHeight / 2);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(curX + indexColWidth - 1, thY, 1, tableHeaderHeight);
  curX += indexColWidth;

  columns.forEach((col, i) => {
    const w = colWidths[i];
    ctx.font = fontSansBold;
    ctx.fillStyle =
      col.role === 'agent'
        ? '#fcd34d'
        : col.role === 'date'
        ? '#7dd3fc'
        : '#e2e8f0';

    if (colIsNumeric[i]) {
      ctx.textAlign = 'right';
      ctx.fillText(col.displayLabel, curX + w - 10, thY + tableHeaderHeight / 2);
    } else {
      ctx.textAlign = 'left';
      ctx.fillText(col.displayLabel, curX + 10, thY + tableHeaderHeight / 2);
    }
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(curX + w - 1, thY, 1, tableHeaderHeight);
    curX += w;
  });

  // Table Data Rows
  let curY = thY + tableHeaderHeight;
  visibleRows.forEach((row, rIdx) => {
    const isTotal = isSummaryOrTotalRow(row);
    ctx.fillStyle = isTotal
      ? 'rgba(245, 158, 11, 0.10)'
      : rIdx % 2 === 0
      ? '#0f172a'
      : '#131d33';
    ctx.fillRect(cardX, curY, cardWidth, rowHeight);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cardX, curY + rowHeight - 1, cardWidth, 1);

    let rx = cardX;
    ctx.font = fontMono;
    ctx.fillStyle = isTotal ? '#fbbf24' : '#64748b';
    ctx.textAlign = 'center';
    ctx.fillText(String(rIdx + 1), rx + indexColWidth / 2, curY + rowHeight / 2);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.7)';
    ctx.fillRect(rx + indexColWidth - 1, curY, 1, rowHeight);
    rx += indexColWidth;

    columns.forEach((col, i) => {
      const w = colWidths[i];
      const cellText = (row[col.colIndex] ?? '').trim() || '--';

      if (isTotal) {
        ctx.font = col.role === 'agent' ? fontSansBold : fontMonoBold;
        ctx.fillStyle = '#fde68a';
      } else if (col.role === 'agent') {
        ctx.font = fontSansBold;
        ctx.fillStyle = '#ffffff';
      } else if (col.role === 'date') {
        ctx.font = fontMono;
        ctx.fillStyle = '#bae6fd';
      } else {
        ctx.font = fontMono;
        ctx.fillStyle = cellText === '--' ? '#475569' : '#e2e8f0';
      }

      if (colIsNumeric[i]) {
        ctx.textAlign = 'right';
        ctx.fillText(cellText, rx + w - 10, curY + rowHeight / 2);
      } else {
        ctx.textAlign = 'left';
        ctx.fillText(cellText, rx + 10, curY + rowHeight / 2);
      }

      ctx.fillStyle = 'rgba(30, 41, 59, 0.65)';
      ctx.fillRect(rx + w - 1, curY, 1, rowHeight);
      rx += w;
    });

    curY += rowHeight;
  });

  // Bottom AVG Footer Row
  if (avgRow) {
    ctx.fillStyle = 'rgba(6, 78, 59, 0.55)';
    ctx.fillRect(cardX, curY, cardWidth, avgHeight);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(cardX, curY, cardWidth, 2);

    let ax = cardX;
    ctx.font = fontMonoBold;
    ctx.fillStyle = '#6ee7b7';
    ctx.textAlign = 'center';
    ctx.fillText('AVG', ax + indexColWidth / 2, curY + avgHeight / 2 + 1);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(ax + indexColWidth - 1, curY, 1, avgHeight);
    ax += indexColWidth;

    columns.forEach((col, i) => {
      const w = colWidths[i];
      const val = avgRow[col.colIndex] || '—';
      ctx.font = fontMonoBold;
      ctx.fillStyle = val !== '—' ? '#6ee7b7' : '#475569';

      if (colIsNumeric[i]) {
        ctx.textAlign = 'right';
        ctx.fillText(val, ax + w - 10, curY + avgHeight / 2 + 1);
      } else {
        ctx.textAlign = 'left';
        ctx.fillText(val, ax + 10, curY + avgHeight / 2 + 1);
      }
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(ax + w - 1, curY, 1, avgHeight);
      ax += w;
    });

    curY += avgHeight;
  }

  // Footer note
  ctx.fillStyle = '#090f1d';
  ctx.fillRect(cardX, curY, cardWidth, footerHeight);
  ctx.font = fontSans;
  ctx.fillStyle = '#64748b';
  ctx.textAlign = 'left';
  const capNote =
    totalRows > maxRows
      ? `Showing first ${visibleRows.length} of ${totalRows} rows — filter rows in Leader Vault for specific slices.`
      : `Team Performance Export • ${totalRows} row${totalRows === 1 ? '' : 's'} • Unclipped Scorecard View`;
  ctx.fillText(capNote, cardX + 16, curY + footerHeight / 2);

  ctx.textAlign = 'right';
  ctx.fillText(new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), cardX + cardWidth - 16, curY + footerHeight / 2);

  ctx.restore();

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(b => {
      if (b) resolve(b);
      else reject(new Error('Failed to generate PNG blob.'));
    }, 'image/png');
  });

  return {
    blob,
    dataUrl,
    renderedRows: visibleRows.length,
    totalRows
  };
}

async function renderLightScorecardPng(options: {
  title: string;
  subtitle: string;
  columns: TableImageExportOptions['columns'];
  rows: string[][];
  avgRow?: Record<number, string>;
  maxRows: number;
  targets: TableScorecardTargets;
  totalFooterLabel: string;
}): Promise<{ blob: Blob; dataUrl: string; renderedRows: number; totalRows: number }> {
  const { title, subtitle, columns, rows, avgRow, maxRows, targets, totalFooterLabel } = options;

  // Separate summary/Total rows from agent rows and place Total at bottom
  const dataRows: string[][] = [];
  let sourceTotalRow: string[] | null = null;
  for (const r of rows) {
    if (isSummaryOrTotalRow(r)) {
      if (!sourceTotalRow) sourceTotalRow = r;
    } else {
      dataRows.push(r);
    }
  }

  const totalRows = dataRows.length;
  const visibleRows = dataRows.slice(0, maxRows);
  const scale = 2;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context.');
  }

  const fontHeader = '700 11.5px "Inter", "Segoe UI", system-ui, -apple-system, sans-serif';
  const fontCell = '500 12px "Inter", "Segoe UI", system-ui, -apple-system, sans-serif';
  const fontCellBold = '700 12px "Inter", "Segoe UI", system-ui, -apple-system, sans-serif';

  // Compute crisp column widths
  const colWidths = columns.map(col => {
    if (col.role === 'agent') {
      ctx.font = fontCellBold;
      let maxW = 145;
      for (const r of visibleRows) {
        const w = ctx.measureText((r[col.colIndex] ?? '').trim()).width;
        if (w > maxW) maxW = w;
      }
      return Math.ceil(Math.max(165, maxW + 28));
    }
    ctx.font = fontHeader;
    const headerW = ctx.measureText(col.displayLabel).width;
    let maxCellW = 0;
    ctx.font = fontCellBold;
    for (const r of visibleRows) {
      const w = ctx.measureText(formatScorecardCellDisplay(col.displayLabel, r[col.colIndex] ?? '')).width;
      if (w > maxCellW) maxCellW = w;
    }
    return Math.ceil(Math.max(92, Math.min(headerW + 22, 138), maxCellW + 26));
  });

  const padX = 22;
  const padY = 20;
  const titleBlockH = 66;
  const headerH = 44;
  const rowH = 34;
  const hasFooter = Boolean(sourceTotalRow || avgRow);
  const footerRowH = hasFooter ? 36 : 0;

  const tableWidth = Math.max(760, colWidths.reduce((s, w) => s + w, 0));
  const totalWidth = padX * 2 + tableWidth;
  const totalHeight = padY * 2 + titleBlockH + headerH + Math.max(1, visibleRows.length) * rowH + footerRowH;

  canvas.width = totalWidth * scale;
  canvas.height = totalHeight * scale;
  ctx.scale(scale, scale);

  // Pure crisp white background matching the executive scorecard PNG
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, totalWidth, totalHeight);

  // Title + Subtitle
  ctx.fillStyle = '#1e3a8a';
  ctx.font = '700 20px "Inter", "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText(title, padX, padY);

  ctx.fillStyle = '#475569';
  ctx.font = '500 12px "Inter", "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, padX, padY + 28);
  ctx.fillText('Red cells are outside target.', padX, padY + 45);

  const tableTop = padY + titleBlockH;

  // Royal blue table header bar
  ctx.fillStyle = '#3b6fd8';
  ctx.fillRect(padX, tableTop, tableWidth, headerH);

  let hx = padX;
  columns.forEach((col, i) => {
    const w = colWidths[i];
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(hx, tableTop, w, headerH);

    ctx.fillStyle = '#ffffff';
    ctx.font = fontHeader;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const words = col.displayLabel.split(' ');
    if (words.length >= 2 && ctx.measureText(col.displayLabel).width > w - 12) {
      const mid = Math.ceil(words.length / 2);
      ctx.fillText(words.slice(0, mid).join(' '), hx + w / 2, tableTop + headerH / 2 - 7, w - 10);
      ctx.fillText(words.slice(mid).join(' '), hx + w / 2, tableTop + headerH / 2 + 7, w - 10);
    } else {
      ctx.fillText(col.displayLabel, hx + w / 2, tableTop + headerH / 2, w - 10);
    }
    hx += w;
  });

  const GREEN_BG = '#e6f4ea';
  const GREEN_TXT = '#137333';
  const RED_BG = '#fce8e6';
  const RED_TXT = '#c5221f';

  // Data Rows
  let ry = tableTop + headerH;
  visibleRows.forEach((row, rIdx) => {
    const baseBg = rIdx % 2 === 0 ? '#ffffff' : '#f8fafc';
    let rx = padX;

    columns.forEach((col, i) => {
      const w = colWidths[i];
      const rawCell = row[col.colIndex] ?? '';
      const displayVal = formatScorecardCellDisplay(col.displayLabel, rawCell);
      const status =
        col.role === 'agent' || col.role === 'date'
          ? 'neutral'
          : evaluateTableCellStatus(col.displayLabel, rawCell, targets);

      let bg = baseBg;
      let color = '#0f172a';
      if (status === 'pass') {
        bg = GREEN_BG;
        color = GREEN_TXT;
      } else if (status === 'fail') {
        bg = RED_BG;
        color = RED_TXT;
      }

      ctx.fillStyle = bg;
      ctx.fillRect(rx, ry, w, rowH);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(rx, ry, w, rowH);

      ctx.fillStyle = color;
      ctx.font = col.role === 'agent' ? fontCellBold : fontCell;
      ctx.textBaseline = 'middle';

      if (col.role === 'agent') {
        ctx.textAlign = 'left';
        ctx.fillText(displayVal, rx + 10, ry + rowH / 2, w - 18);
      } else {
        ctx.textAlign = 'center';
        ctx.fillText(displayVal, rx + w / 2, ry + rowH / 2, w - 12);
      }

      rx += w;
    });

    ry += rowH;
  });

  // Pale blue Total / AVG Footer Row
  if (hasFooter) {
    const GT_BG = '#e8f1fa';
    let fx = padX;
    columns.forEach((col, i) => {
      const w = colWidths[i];
      let rawVal = '';
      if (col.role === 'agent') {
        rawVal = totalFooterLabel;
      } else if (col.role === 'date') {
        rawVal = '—';
      } else if (sourceTotalRow && (sourceTotalRow[col.colIndex] ?? '').trim()) {
        rawVal = sourceTotalRow[col.colIndex];
      } else if (avgRow && avgRow[col.colIndex]) {
        rawVal = avgRow[col.colIndex];
      }

      const displayVal = col.role === 'agent' ? totalFooterLabel : formatScorecardCellDisplay(col.displayLabel, rawVal);
      const status =
        col.role === 'agent' || col.role === 'date'
          ? 'neutral'
          : evaluateTableCellStatus(col.displayLabel, rawVal, targets);

      let bg = GT_BG;
      let color = '#0f172a';
      if (status === 'pass') {
        bg = GREEN_BG;
        color = GREEN_TXT;
      } else if (status === 'fail') {
        bg = RED_BG;
        color = RED_TXT;
      }

      ctx.fillStyle = bg;
      ctx.fillRect(fx, ry, w, footerRowH);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(fx, ry, w, footerRowH);

      ctx.fillStyle = color;
      ctx.font = fontCellBold;
      ctx.textBaseline = 'middle';
      if (col.role === 'agent') {
        ctx.textAlign = 'left';
        ctx.fillText(displayVal, fx + 10, ry + footerRowH / 2, w - 18);
      } else {
        ctx.textAlign = 'center';
        ctx.fillText(displayVal, fx + w / 2, ry + footerRowH / 2, w - 12);
      }

      fx += w;
    });
  }

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(b => {
      if (b) resolve(b);
      else reject(new Error('Failed to generate PNG blob.'));
    }, 'image/png');
  });

  return {
    blob,
    dataUrl,
    renderedRows: visibleRows.length,
    totalRows
  };
}
