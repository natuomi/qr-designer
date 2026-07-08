import { QRMatrix, isFinderCell } from "./qrMatrix";

export type ModuleShape = "square" | "circle" | "rounded" | "diamond";
export type FinderStyle = "default" | "rounded" | "circle" | "leaf" | "cutcorner" | "diamond";
export type GradientType = "none" | "linear" | "radial" | "diagonal";

export interface QRStyleOptions {
  fgColor: string;
  bgColor: string;
  transparentBg?: boolean;
  gradientType?: GradientType;
  gradColor2?: string;
  moduleShape: ModuleShape;
  finderStyle: FinderStyle;
  microRotation?: boolean;
  moduleSize?: number;
  margin?: number;
  logoDataUrl?: string;
  logoSize?: number;
}

// Deterministic per-cell random (0..1)
function cellRng(row: number, col: number): number {
  const n = Math.sin(row * 127.1 + col * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function modulePath(x: number, y: number, s: number, shape: ModuleShape): string {
  const pad = s * 0.08;
  const r = s - pad * 2;
  const ox = x + pad;
  const oy = y + pad;
  const cx = ox + r / 2;
  const cy = oy + r / 2;

  switch (shape) {
    case "circle":
      return `M ${cx} ${oy} a ${r / 2} ${r / 2} 0 1 0 0.001 0 Z`;
    case "rounded": {
      const rr = r * 0.35;
      return `M ${ox + rr},${oy} H ${ox + r - rr} Q ${ox + r},${oy} ${ox + r},${oy + rr} V ${oy + r - rr} Q ${ox + r},${oy + r} ${ox + r - rr},${oy + r} H ${ox + rr} Q ${ox},${oy + r} ${ox},${oy + r - rr} V ${oy + rr} Q ${ox},${oy} ${ox + rr},${oy} Z`;
    }
    case "diamond": {
      const off = (r / 2) * 0.92;
      return `M ${cx},${cy - off} L ${cx + off},${cy} L ${cx},${cy + off} L ${cx - off},${cy} Z`;
    }
    default:
      return `M ${ox},${oy} H ${ox + r} V ${oy + r} H ${ox} Z`;
  }
}

function finderSVG(
  px: number,
  py: number,
  s: number,
  style: FinderStyle,
  fill: string,
  bgColor: string
): string {
  const outer = s * 7;
  const mid = s * 5;
  const inner = s * 3;
  const cx = px + outer / 2;
  const cy = py + outer / 2;

  // helper: rounded rect path
  const rrect = (x: number, y: number, w: number, h: number, r: number) =>
    `M ${x + r},${y} H ${x + w - r} Q ${x + w},${y} ${x + w},${y + r} V ${y + h - r} Q ${x + w},${y + h} ${x + w - r},${y + h} H ${x + r} Q ${x},${y + h} ${x},${y + h - r} V ${y + r} Q ${x},${y} ${x + r},${y} Z`;

  let outerPath: string;
  let midPath: string;
  let innerPath: string;
  const ix = cx - inner / 2;
  const iy = cy - inner / 2;

  if (style === "circle") {
    const ro = outer / 2;
    const rm = mid / 2;
    const ri = inner / 2;
    outerPath = `M ${cx},${py} a ${ro},${ro} 0 1 0 0.001,0 Z`;
    midPath   = `M ${cx},${cy - rm} a ${rm},${rm} 0 1 0 0.001,0 Z`;
    innerPath = `M ${cx},${cy - ri} a ${ri},${ri} 0 1 0 0.001,0 Z`;

  } else if (style === "leaf") {
    const rro = outer / 2 * 0.45;
    const rrm = mid  / 2 * 0.45;
    const rri = inner / 2 * 0.45;
    outerPath = rrect(px, py, outer, outer, rro);
    midPath   = rrect(cx - mid / 2, cy - mid / 2, mid, mid, rrm);
    innerPath = rrect(ix, iy, inner, inner, rri);

  } else if (style === "rounded") {
    outerPath = rrect(px, py, outer, outer, s * 1.2);
    midPath   = rrect(cx - mid / 2, cy - mid / 2, mid, mid, s * 0.8);
    innerPath = rrect(ix, iy, inner, inner, s * 0.6);

  } else if (style === "cutcorner") {
    // top-right + bottom-left corners clipped
    const cut = s * 1.8;
    outerPath = `M ${px},${py} H ${px + outer - cut} L ${px + outer},${py + cut} V ${py + outer} H ${px + cut} L ${px},${py + outer - cut} Z`;
    const icut = s * 0.8;
    const mx2 = cx - mid / 2; const my2 = cy - mid / 2;
    midPath = `M ${mx2},${my2} H ${mx2 + mid - icut} L ${mx2 + mid},${my2 + icut} V ${my2 + mid} H ${mx2 + icut} L ${mx2},${my2 + mid - icut} Z`;
    innerPath = `M ${ix},${iy} H ${ix + inner - icut * 0.4} L ${ix + inner},${iy + icut * 0.4} V ${iy + inner} H ${ix + icut * 0.4} L ${ix},${iy + inner - icut * 0.4} Z`;

  } else if (style === "diamond") {
    const ho = outer / 2;
    const hm = mid   / 2;
    const hi = inner / 2;
    outerPath = `M ${cx},${py} L ${px + outer},${cy} L ${cx},${py + outer} L ${px},${cy} Z`;
    midPath   = `M ${cx},${cy - hm} L ${cx + hm},${cy} L ${cx},${cy + hm} L ${cx - hm},${cy} Z`;
    innerPath = `M ${cx},${cy - hi} L ${cx + hi},${cy} L ${cx},${cy + hi} L ${cx - hi},${cy} Z`;

  } else {
    // default square
    outerPath = `M ${px},${py} H ${px + outer} V ${py + outer} H ${px} Z`;
    midPath   = `M ${cx - mid/2},${cy - mid/2} H ${cx + mid/2} V ${cy + mid/2} H ${cx - mid/2} Z`;
    innerPath = `M ${ix},${iy} H ${ix + inner} V ${iy + inner} H ${ix} Z`;
  }

  return `<path d="${outerPath}" fill="${fill}"/>
    <path d="${midPath}" fill="${bgColor}"/>
    <path d="${innerPath}" fill="${fill}"/>`;
}

function buildDefs(
  gradType: GradientType,
  fgColor: string,
  gradColor2: string,
  totalPx: number
): string {
  if (gradType === "none") return "";
  const c2 = gradColor2 || fgColor;

  if (gradType === "radial") {
    return `<defs>
  <radialGradient id="fgGrad" gradientUnits="userSpaceOnUse"
    cx="${totalPx / 2}" cy="${totalPx / 2}" r="${totalPx * 0.6}">
    <stop offset="0%" stop-color="${fgColor}"/>
    <stop offset="100%" stop-color="${c2}"/>
  </radialGradient>
</defs>`;
  }

  const x2 = gradType === "diagonal" ? `${totalPx}` : `${totalPx}`;
  const y2 = gradType === "diagonal" ? "0" : `${totalPx}`;
  const x1 = "0";
  const y1 = gradType === "diagonal" ? `${totalPx}` : "0";

  return `<defs>
  <linearGradient id="fgGrad" gradientUnits="userSpaceOnUse"
    x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">
    <stop offset="0%" stop-color="${fgColor}"/>
    <stop offset="100%" stop-color="${c2}"/>
  </linearGradient>
</defs>`;
}

export function buildSVG(matrix: QRMatrix, options: QRStyleOptions): string {
  const {
    fgColor,
    bgColor,
    transparentBg = false,
    gradientType = "none",
    gradColor2 = fgColor,
    moduleShape,
    finderStyle,
    microRotation = false,
    moduleSize: ms = 10,
    margin = 3,
    logoDataUrl,
    logoSize = 0.22,
  } = options;

  const { data, size } = matrix;
  const totalPx = (size + margin * 2) * ms;
  const offset = margin * ms;

  const useGrad = gradientType !== "none";
  const fill = useGrad ? "url(#fgGrad)" : fgColor;

  const defs = buildDefs(gradientType, fgColor, gradColor2, totalPx);

  // Background rect (skip if transparent)
  const bgRect = transparentBg
    ? ""
    : `<rect width="${totalPx}" height="${totalPx}" fill="${bgColor}"/>`;

  // For finder pattern white ring: keep bgColor even on transparent bg
  // (scanner needs the contrast; we use white as fallback)
  const finderBg = bgColor;

  // Finder positions
  const finderPositions = [
    { row: 0, col: 0 },
    { row: 0, col: size - 7 },
    { row: size - 7, col: 0 },
  ];

  // Data modules
  let paths = "";
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!data[r * size + c]) continue;
      if (isFinderCell(r, c, size)) continue;

      const x = offset + c * ms;
      const y = offset + r * ms;
      const cx = x + ms / 2;
      const cy = y + ms / 2;

      let transform = "";
      if (microRotation) {
        const angle = (cellRng(r, c) - 0.5) * 28; // ±14°
        transform = ` transform="rotate(${angle.toFixed(2)},${cx.toFixed(1)},${cy.toFixed(1)})"`;
      }

      paths += `<path d="${modulePath(x, y, ms, moduleShape)}" fill="${fill}"${transform}/>`;
    }
  }

  // Finder patterns
  let finders = "";
  for (const fp of finderPositions) {
    const px = offset + fp.col * ms;
    const py = offset + fp.row * ms;
    finders += finderSVG(px, py, ms, finderStyle, fill, finderBg);
  }

  // Logo
  let logoEl = "";
  if (logoDataUrl) {
    const lSize = totalPx * logoSize;
    const lx = (totalPx - lSize) / 2;
    const ly = (totalPx - lSize) / 2;
    const padding = lSize * 0.14;
    logoEl = `
  <rect x="${lx - padding}" y="${ly - padding}" width="${lSize + padding * 2}" height="${lSize + padding * 2}" rx="${padding * 1.5}" fill="${bgColor}" opacity="0.95"/>
  <image href="${logoDataUrl}" x="${lx}" y="${ly}" width="${lSize}" height="${lSize}" preserveAspectRatio="xMidYMid meet"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${totalPx} ${totalPx}" width="${totalPx}" height="${totalPx}">
${defs}
${bgRect}
${paths}
${finders}
${logoEl}
</svg>`;
}

export function svgToPngDataUrl(svgString: string, size: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const img = new Image();
    const blob = new Blob([svgString], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      ctx.drawImage(img, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = reject;
    img.src = url;
  });
}
