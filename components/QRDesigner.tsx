"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { getQRMatrix, QRMatrix } from "@/lib/qrMatrix";
import { buildSVG, svgToPngDataUrl, ModuleShape, FinderStyle, GradientType } from "@/lib/svgQR";

const MODULE_SHAPES: { value: ModuleShape; label: string }[] = [
  { value: "square",   label: "スクエア" },
  { value: "rounded",  label: "ラウンド" },
  { value: "circle",   label: "ドット" },
  { value: "diamond",  label: "ダイヤ" },
];

const FINDER_STYLES: { value: FinderStyle; label: string }[] = [
  { value: "default",   label: "スクエア" },
  { value: "rounded",   label: "ラウンド" },
  { value: "circle",    label: "サークル" },
  { value: "leaf",      label: "スクワークル" },
  { value: "cutcorner", label: "カットコーナー" },
  { value: "diamond",   label: "ダイヤ" },
];

const GRADIENT_TYPES: { value: GradientType; label: string }[] = [
  { value: "none",     label: "なし" },
  { value: "linear",   label: "縦横" },
  { value: "diagonal", label: "斜め" },
  { value: "radial",   label: "放射" },
];

// Solid presets
const COLOR_PRESETS = [
  { fgColor: "#1a3028", bgColor: "#ffffff", label: "Classic" },
  { fgColor: "#5BB8A3", bgColor: "#ffffff", label: "Mint" },
  { fgColor: "#ffffff", bgColor: "#1a3028", label: "Dark" },
  { fgColor: "#4A90D9", bgColor: "#EFF7FF", label: "Blue" },
  { fgColor: "#E74C3C", bgColor: "#FFF5F5", label: "Red" },
  { fgColor: "#9B59B6", bgColor: "#F8F0FF", label: "Purple" },
];

// Gradient presets [fg, grad2, bg, gradType]
const GRAD_PRESETS: { c1: string; c2: string; bg: string; gt: GradientType; label: string }[] = [
  { c1: "#5BB8A3", c2: "#4A90D9", bg: "#ffffff", gt: "diagonal", label: "Ocean" },
  { c1: "#E74C3C", c2: "#F5A623", bg: "#ffffff", gt: "diagonal", label: "Sunset" },
  { c1: "#9B59B6", c2: "#4A90D9", bg: "#ffffff", gt: "radial",   label: "Aurora" },
  { c1: "#1a3028", c2: "#5BB8A3", bg: "#ffffff", gt: "linear",   label: "Forest" },
  { c1: "#F5A623", c2: "#E74C3C", bg: "#1a1a1a", gt: "radial",   label: "Fire" },
];

interface GenerateOptions {
  url: string;
  fgColor: string;
  bgColor: string;
  transparentBg: boolean;
  gradType: GradientType;
  gradColor2: string;
  moduleShape: ModuleShape;
  finderStyle: FinderStyle;
  microRotation: boolean;
  logo?: string;
  logoSize: number;
}

export default function QRDesigner() {
  const [url, setUrl] = useState("https://");
  const [fgColor, setFgColor] = useState("#1a3028");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [transparentBg, setTransparentBg] = useState(false);
  const [gradType, setGradType] = useState<GradientType>("none");
  const [gradColor2, setGradColor2] = useState("#4A90D9");
  const [moduleShape, setModuleShape] = useState<ModuleShape>("rounded");
  const [finderStyle, setFinderStyle] = useState<FinderStyle>("rounded");
  const [microRotation, setMicroRotation] = useState(false);
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>();
  const [logoSize, setLogoSize] = useState(0.22);

  const [svgString, setSvgString] = useState<string>("");
  const [matrix, setMatrix] = useState<QRMatrix | null>(null);
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const generate = useCallback(async (opts: GenerateOptions) => {
    if (!opts.url || opts.url === "https://") {
      setSvgString(""); setMatrix(null); return;
    }
    setGenerating(true); setError("");
    try {
      const mat = await getQRMatrix(opts.url, "H");
      setMatrix(mat);
      const svg = buildSVG(mat, {
        fgColor: opts.fgColor,
        bgColor: opts.bgColor,
        transparentBg: opts.transparentBg,
        gradientType: opts.gradType,
        gradColor2: opts.gradColor2,
        moduleShape: opts.moduleShape,
        finderStyle: opts.finderStyle,
        microRotation: opts.microRotation,
        moduleSize: 10,
        margin: 3,
        logoDataUrl: opts.logo,
        logoSize: opts.logoSize,
      });
      setSvgString(svg);
    } catch {
      setError("URLが無効です");
      setSvgString("");
    } finally {
      setGenerating(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      generate({ url, fgColor, bgColor, transparentBg, gradType, gradColor2, moduleShape, finderStyle, microRotation, logo: logoDataUrl, logoSize });
    }, 280);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [url, fgColor, bgColor, transparentBg, gradType, gradColor2, moduleShape, finderStyle, microRotation, logoDataUrl, logoSize, generate]);

  const downloadSVG = () => {
    if (!svgString) return;
    const blob = new Blob([svgString], { type: "image/svg+xml" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "qr-design.svg";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const downloadPNG = async () => {
    if (!svgString) return;
    const s = (matrix ? matrix.size + 6 : 37) * 10 * 4;
    const dataUrl = await svgToPngDataUrl(svgString, s);
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = "qr-design.png";
    a.click();
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setLogoDataUrl(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  // ─── small UI helpers ────────────────────────────────────────────
  const Pill = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) => (
    <button
      onClick={onClick}
      className={`py-2 px-1 rounded-xl text-xs font-medium transition-all ${
        active ? "bg-[#5BB8A3] text-white shadow-md scale-105" : "bg-white/40 hover:bg-white/60"
      }`}
    >
      {children}
    </button>
  );

  const Toggle = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
    <label className="flex items-center gap-3 cursor-pointer select-none">
      <div
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-5 rounded-full transition-colors ${checked ? "bg-[#5BB8A3]" : "bg-white/40 border border-white/30"}`}
      >
        <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"}`} />
      </div>
      <span className="text-sm">{label}</span>
    </label>
  );

  const gradPreviewStyle = (gt: GradientType, c1: string, c2: string) => {
    if (gt === "radial") return { background: `radial-gradient(circle, ${c1}, ${c2})` };
    if (gt === "diagonal") return { background: `linear-gradient(135deg, ${c1}, ${c2})` };
    return { background: `linear-gradient(to bottom, ${c1}, ${c2})` };
  };

  return (
    <div className="min-h-screen flex flex-col items-center py-10 px-4 gap-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: "var(--font-space-grotesk)" }}>
          QR デザイナー
        </h1>
        <p className="text-sm mt-1 opacity-60">デザイン性の高いQRコードを生成</p>
      </div>

      <div className="w-full max-w-5xl flex flex-col lg:flex-row gap-6">
        {/* ── Left: Controls ─────────────────────────────────────── */}
        <div className="flex-1 flex flex-col gap-4">

          {/* URL */}
          <div className="glass-card p-5 rounded-2xl flex flex-col gap-3">
            <label className="text-xs font-semibold uppercase tracking-widest opacity-60">URL</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full rounded-xl px-4 py-3 text-sm outline-none border border-white/30 bg-white/40 focus:bg-white/60 transition-colors"
              style={{ color: "var(--text-dark)" }}
            />
            {error && <p className="text-red-500 text-xs">{error}</p>}
          </div>

          {/* Module shape */}
          <div className="glass-card p-5 rounded-2xl flex flex-col gap-3">
            <label className="text-xs font-semibold uppercase tracking-widest opacity-60">モジュール形状</label>
            <div className="grid grid-cols-4 gap-2">
              {MODULE_SHAPES.map((s) => (
                <Pill key={s.value} active={moduleShape === s.value} onClick={() => setModuleShape(s.value)}>{s.label}</Pill>
              ))}
            </div>
          </div>

          {/* Finder style */}
          <div className="glass-card p-5 rounded-2xl flex flex-col gap-3">
            <label className="text-xs font-semibold uppercase tracking-widest opacity-60">コーナー形状</label>
            <div className="grid grid-cols-3 gap-2">
              {FINDER_STYLES.map((s) => (
                <Pill key={s.value} active={finderStyle === s.value} onClick={() => setFinderStyle(s.value)}>{s.label}</Pill>
              ))}
            </div>
          </div>

          {/* Colors + Gradient */}
          <div className="glass-card p-5 rounded-2xl flex flex-col gap-4">
            <label className="text-xs font-semibold uppercase tracking-widest opacity-60">カラー</label>

            {/* Solid presets */}
            <div>
              <p className="text-xs opacity-50 mb-2">ソリッド</p>
              <div className="flex gap-2 flex-wrap">
                {COLOR_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => { setFgColor(p.fgColor); setBgColor(p.bgColor); setGradType("none"); }}
                    title={p.label}
                    className="w-8 h-8 rounded-lg border-2 border-white/40 shadow-sm hover:scale-110 transition-transform"
                    style={{ background: `linear-gradient(135deg, ${p.fgColor} 50%, ${p.bgColor} 50%)` }}
                  />
                ))}
              </div>
            </div>

            {/* Gradient presets */}
            <div>
              <p className="text-xs opacity-50 mb-2">グラデーション</p>
              <div className="flex gap-2 flex-wrap">
                {GRAD_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => { setFgColor(p.c1); setGradColor2(p.c2); setBgColor(p.bg); setGradType(p.gt); }}
                    title={p.label}
                    className="w-8 h-8 rounded-lg border-2 border-white/40 shadow-sm hover:scale-110 transition-transform"
                    style={gradPreviewStyle(p.gt, p.c1, p.c2)}
                  />
                ))}
              </div>
            </div>

            {/* Color pickers */}
            <div className="flex gap-3 flex-wrap">
              <div className="flex items-center gap-2 bg-white/30 rounded-xl px-3 py-2 flex-1 min-w-[120px]">
                <input type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} />
                <div>
                  <p className="text-xs font-semibold">{gradType !== "none" ? "開始色" : "前景色"}</p>
                  <p className="text-xs opacity-50 uppercase">{fgColor}</p>
                </div>
              </div>
              {gradType !== "none" && (
                <div className="flex items-center gap-2 bg-white/30 rounded-xl px-3 py-2 flex-1 min-w-[120px]">
                  <input type="color" value={gradColor2} onChange={(e) => setGradColor2(e.target.value)} />
                  <div>
                    <p className="text-xs font-semibold">終了色</p>
                    <p className="text-xs opacity-50 uppercase">{gradColor2}</p>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-2 bg-white/30 rounded-xl px-3 py-2 flex-1 min-w-[120px]">
                <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} />
                <div>
                  <p className="text-xs font-semibold">背景色</p>
                  <p className="text-xs opacity-50 uppercase">{bgColor}</p>
                </div>
              </div>
            </div>

            {/* Gradient type */}
            <div>
              <p className="text-xs opacity-50 mb-2">グラデーション方向</p>
              <div className="grid grid-cols-4 gap-2">
                {GRADIENT_TYPES.map((g) => (
                  <Pill key={g.value} active={gradType === g.value} onClick={() => setGradType(g.value)}>{g.label}</Pill>
                ))}
              </div>
            </div>
          </div>

          {/* Effects */}
          <div className="glass-card p-5 rounded-2xl flex flex-col gap-4">
            <label className="text-xs font-semibold uppercase tracking-widest opacity-60">エフェクト</label>
            <Toggle
              checked={microRotation}
              onChange={setMicroRotation}
              label="微回転（ランダム回転）"
            />
            <Toggle
              checked={transparentBg}
              onChange={setTransparentBg}
              label="透明背景"
            />
          </div>

          {/* Logo */}
          <div className="glass-card p-5 rounded-2xl flex flex-col gap-3">
            <label className="text-xs font-semibold uppercase tracking-widest opacity-60">ロゴ（オプション）</label>
            <div className="flex items-center gap-3">
              <button
                onClick={() => fileRef.current?.click()}
                className="flex-1 py-2 px-4 rounded-xl text-sm bg-white/40 hover:bg-white/60 transition-colors border border-white/30"
              >
                {logoDataUrl ? "ロゴ変更" : "ロゴをアップロード"}
              </button>
              {logoDataUrl && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logoDataUrl} alt="logo" className="w-10 h-10 rounded-lg object-contain bg-white/50 p-1" />
                  <button onClick={() => setLogoDataUrl(undefined)} className="text-xs text-red-400 hover:text-red-600">削除</button>
                </>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
            {logoDataUrl && (
              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-xs opacity-60">
                  <span>サイズ</span><span>{Math.round(logoSize * 100)}%</span>
                </div>
                <input
                  type="range" min={10} max={30}
                  value={Math.round(logoSize * 100)}
                  onChange={(e) => setLogoSize(Number(e.target.value) / 100)}
                  className="w-full accent-[#5BB8A3]"
                />
              </div>
            )}
          </div>
        </div>

        {/* ── Right: Preview ──────────────────────────────────────── */}
        <div className="lg:w-[380px] flex flex-col gap-4">
          <div className="glass-card p-6 rounded-2xl flex flex-col items-center gap-4 sticky top-6">
            <label className="text-xs font-semibold uppercase tracking-widest opacity-60 self-start">プレビュー</label>

            {/* Preview area — checkerboard when transparent */}
            <div
              className="w-full aspect-square rounded-xl overflow-hidden flex items-center justify-center border border-white/20"
              style={{
                background: transparentBg
                  ? "repeating-conic-gradient(#ccc 0% 25%, #fff 0% 50%) 0 0 / 16px 16px"
                  : "rgba(255,255,255,0.3)",
              }}
            >
              {generating && (
                <div className="flex flex-col items-center gap-2 opacity-40">
                  <div className="w-8 h-8 rounded-full border-2 border-[#5BB8A3] border-t-transparent animate-spin" />
                  <span className="text-xs">生成中...</span>
                </div>
              )}
              {!generating && svgString && (
                <div className="w-full h-full flex items-center justify-center p-2"
                  dangerouslySetInnerHTML={{ __html: svgString }} />
              )}
              {!generating && !svgString && (
                <div className="text-center opacity-30 p-8">
                  <div className="text-6xl mb-3">⬛</div>
                  <p className="text-xs">URLを入力してください</p>
                </div>
              )}
            </div>

            {svgString && (
              <div className="w-full flex gap-3">
                <button
                  onClick={downloadSVG}
                  className="flex-1 py-3 rounded-xl text-sm font-semibold bg-white/50 hover:bg-white/70 transition-all border border-white/30"
                >
                  SVG 保存
                </button>
                <button
                  onClick={downloadPNG}
                  className="flex-1 py-3 rounded-xl text-sm font-semibold text-white transition-all shadow-md hover:shadow-lg hover:brightness-105"
                  style={{ background: "var(--brand)" }}
                >
                  PNG 保存
                </button>
              </div>
            )}

            {svgString && (
              <p className="text-xs opacity-40 text-center">PNG は 4× 解像度で出力</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
