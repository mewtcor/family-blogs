"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Eraser,
  Palette,
  Trash2,
  Undo2,
  X,
  Check,
  Pencil,
  Square,
  Circle,
  Minus,
  PaintBucket,
  Stamp,
  LayoutGrid,
} from "lucide-react";

const COLORS = [
  "#111827",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#ffffff",
];

const STAMPS = ["⭐", "❤️", "🔥", "⚡", "🌈", "👑", "🐱", "🚀", "💥", "✨"];

type Tool = "pen" | "line" | "rect" | "circle" | "fill" | "stamp" | "eraser";
type BgTemplate = "blank" | "comic4" | "lined" | "grid";

interface DoodlePadModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (blob: Blob) => Promise<void>;
}

function hexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b, 255];
}

function drawTemplate(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tpl: BgTemplate
) {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);

  if (tpl === "comic4") {
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 5;
    const pad = 24;
    const gap = 18;
    const pw = (w - pad * 2 - gap) / 2;
    const ph = (h - pad * 2 - gap) / 2;
    ctx.strokeRect(pad, pad, pw, ph);
    ctx.strokeRect(pad + pw + gap, pad, pw, ph);
    ctx.strokeRect(pad, pad + ph + gap, pw, ph);
    ctx.strokeRect(pad + pw + gap, pad + ph + gap, pw, ph);
  } else if (tpl === "lined") {
    ctx.strokeStyle = "#dbeafe";
    ctx.lineWidth = 1.5;
    for (let y = 44; y < h; y += 34) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "#fca5a5";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(72, 0);
    ctx.lineTo(72, h);
    ctx.stroke();
  } else if (tpl === "grid") {
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    for (let x = 28; x < w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 28; y < h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }
}

export default function DoodlePadModal({
  open,
  onClose,
  onSave,
}: DoodlePadModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const snapshotRef = useRef<ImageData | null>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);

  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState("#111827");
  const [size, setSize] = useState(6);
  const [stamp, setStamp] = useState("⭐");
  const [template, setTemplate] = useState<BgTemplate>("blank");
  const [drawing, setDrawing] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    drawTemplate(ctx, canvas.width, canvas.height, "blank");
    setTemplate("blank");
    setHistory([canvas.toDataURL()]);
  }, [open]);

  if (!open) return null;

  function pushHistory() {
    const canvas = canvasRef.current;
    if (canvas) {
      setHistory((prev) => [...prev.slice(-19), canvas.toDataURL()]);
    }
  }

  function applyTemplate(nextTpl: BgTemplate) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    setTemplate(nextTpl);
    drawTemplate(ctx, canvas.width, canvas.height, nextTpl);
    pushHistory();
  }

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function floodFill(startX: number, startY: number, fillHex: string) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const sx = Math.floor(startX);
    const sy = Math.floor(startY);
    if (sx < 0 || sx >= w || sy < 0 || sy >= h) return;

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const startIdx = (sy * w + sx) * 4;
    const sr = data[startIdx];
    const sg = data[startIdx + 1];
    const sb = data[startIdx + 2];
    const [fr, fg, fb, fa] = hexToRgba(fillHex);

    if (Math.abs(sr - fr) < 8 && Math.abs(sg - fg) < 8 && Math.abs(sb - fb) < 8) {
      return;
    }

    const tol = 32;
    const visited = new Uint8Array(w * h);
    const stack: number[] = [sx, sy];

    while (stack.length > 0) {
      const y = stack.pop()!;
      const x = stack.pop()!;
      const pos = y * w + x;
      if (visited[pos]) continue;
      const idx = pos * 4;
      if (
        Math.abs(data[idx] - sr) > tol ||
        Math.abs(data[idx + 1] - sg) > tol ||
        Math.abs(data[idx + 2] - sb) > tol
      ) {
        continue;
      }

      visited[pos] = 1;
      data[idx] = fr;
      data[idx + 1] = fg;
      data[idx + 2] = fb;
      data[idx + 3] = fa;

      if (x > 0) stack.push(x - 1, y);
      if (x < w - 1) stack.push(x + 1, y);
      if (y > 0) stack.push(x, y - 1);
      if (y < h - 1) stack.push(x, y + 1);
    }

    ctx.putImageData(imgData, 0, 0);
    pushHistory();
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const pt = getPoint(e);

    if (tool === "fill") {
      floodFill(pt.x, pt.y, color);
      return;
    }

    if (tool === "stamp") {
      ctx.font = `${Math.max(28, size * 5)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(stamp, pt.x, pt.y);
      pushHistory();
      return;
    }

    canvas.setPointerCapture(e.pointerId);
    startRef.current = pt;
    setDrawing(true);

    if (tool === "pen" || tool === "eraser") {
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = tool === "eraser" ? "#ffffff" : color;
      ctx.lineWidth = tool === "eraser" ? size * 3 : size;
    } else {
      snapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const pt = getPoint(e);

    if (tool === "pen" || tool === "eraser") {
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (startRef.current && snapshotRef.current) {
      ctx.putImageData(snapshotRef.current, 0, 0);
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const s = startRef.current;

      if (tool === "line") {
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      } else if (tool === "rect") {
        ctx.strokeRect(s.x, s.y, pt.x - s.x, pt.y - s.y);
      } else if (tool === "circle") {
        const rx = Math.abs(pt.x - s.x) / 2;
        const ry = Math.abs(pt.y - s.y) / 2;
        const cx = (s.x + pt.x) / 2;
        const cy = (s.y + pt.y) / 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function handlePointerUp() {
    if (!drawing) return;
    setDrawing(false);
    startRef.current = null;
    snapshotRef.current = null;
    pushHistory();
  }

  function handleUndo() {
    if (history.length <= 1) return;
    const prev = history[history.length - 2];
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      setHistory((h) => h.slice(0, -1));
    };
    img.src = prev;
  }

  function handleClear() {
    applyTemplate(template);
  }

  async function handleFinish() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSaving(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );
      if (blob) {
        await onSave(blob);
        onClose();
      }
    } finally {
      setSaving(false);
    }
  }

  const toolBtn = (id: Tool, label: string, icon: React.ReactNode) => (
    <button
      key={id}
      type="button"
      onClick={() => setTool(id)}
      title={label}
      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border transition ${
        tool === id
          ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
          : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
      }`}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
      <div className="w-full max-w-4xl rounded-2xl bg-white text-slate-900 shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[95vh]">
        <div className="flex items-center justify-between px-5 py-3 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 text-white">
          <div className="flex items-center gap-2 font-extrabold text-lg">
            <Palette className="w-5 h-5" />
            Doodle Studio
          </div>

          <div className="flex items-center gap-1.5">
            <LayoutGrid className="w-4 h-4 opacity-85" />
            {(
              [
                ["blank", "Blank"],
                ["comic4", "4-Panel Comic"],
                ["lined", "Notebook"],
                ["grid", "Grid"],
              ] as [BgTemplate, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => applyTemplate(id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  template === id
                    ? "bg-white text-indigo-700"
                    : "bg-white/15 hover:bg-white/25 text-white"
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={onClose}
              className="ml-2 p-1.5 rounded-lg hover:bg-white/20 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tools & Colors */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {toolBtn("pen", "Pen", <Pencil className="w-3.5 h-3.5" />)}
              {toolBtn("line", "Line", <Minus className="w-3.5 h-3.5" />)}
              {toolBtn("rect", "Box", <Square className="w-3.5 h-3.5" />)}
              {toolBtn("circle", "Circle", <Circle className="w-3.5 h-3.5" />)}
              {toolBtn("fill", "Fill", <PaintBucket className="w-3.5 h-3.5" />)}
              {toolBtn("stamp", "Stamp", <Stamp className="w-3.5 h-3.5" />)}
              {toolBtn("eraser", "Eraser", <Eraser className="w-3.5 h-3.5" />)}
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-600">
                Size {size}
              </label>
              <input
                type="range"
                min={2}
                max={24}
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
                className="w-24 accent-indigo-600"
              />
              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length <= 1}
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 disabled:opacity-40 flex items-center gap-1"
              >
                <Undo2 className="w-3.5 h-3.5" /> Undo
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setColor(c);
                    if (tool === "eraser") setTool("pen");
                  }}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    tool !== "eraser" && color === c
                      ? "scale-115 border-indigo-600 ring-2 ring-indigo-300"
                      : "border-slate-300"
                  }`}
                  style={{ backgroundColor: c }}
                  title={c}
                />
              ))}
            </div>

            {tool === "stamp" && (
              <div className="flex items-center gap-1 flex-wrap bg-white px-2 py-1 rounded-xl border border-slate-200">
                <span className="text-[11px] font-bold text-slate-500 mr-1">
                  Pick stamp:
                </span>
                {STAMPS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStamp(s)}
                    className={`w-7 h-7 rounded-lg text-base flex items-center justify-center transition ${
                      stamp === s
                        ? "bg-indigo-100 ring-2 ring-indigo-500 scale-110"
                        : "hover:bg-slate-100"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Canvas */}
        <div className="p-3 bg-slate-200/75 flex-1 overflow-auto flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={920}
            height={520}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="w-full max-w-[820px] aspect-[920/520] bg-white rounded-xl shadow-inner border border-slate-300 cursor-crosshair touch-none"
          />
        </div>

        <div className="px-5 py-3 bg-white border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleFinish}
            disabled={saving}
            className="px-5 py-2 rounded-xl text-sm font-extrabold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            {saving ? "Inserting..." : "Insert Doodle"}
          </button>
        </div>
      </div>
    </div>
  );
}
