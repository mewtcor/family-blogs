"use client";

import React, { useEffect, useRef, useState } from "react";
import { ShieldAlert, Undo2, RotateCcw, Check, X } from "lucide-react";

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ImageBlurModalProps {
  imageUrl: string | null;
  onClose: () => void;
  onSaved: (newUrl: string) => void;
}

export default function ImageBlurModal({
  imageUrl,
  onClose,
  onSaved,
}: ImageBlurModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [boxes, setBoxes] = useState<Rect[]>([]);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(
    null
  );
  const [currentRect, setCurrentRect] = useState<Rect | null>(null);
  const [pixelSize, setPixelSize] = useState(18);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!imageUrl) return;
    setBoxes([]);
    setCurrentRect(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imgRef.current = img;
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      redraw(img, [], null, pixelSize);
    };
    img.src = imageUrl;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageUrl]);

  useEffect(() => {
    if (imgRef.current) {
      redraw(imgRef.current, boxes, currentRect, pixelSize);
    }
  }, [boxes, currentRect, pixelSize]);

  function pixelateRegion(
    ctx: CanvasRenderingContext2D,
    rect: Rect,
    blockSize: number
  ) {
    const x = Math.max(0, Math.floor(rect.w < 0 ? rect.x + rect.w : rect.x));
    const y = Math.max(0, Math.floor(rect.h < 0 ? rect.y + rect.h : rect.y));
    const w = Math.abs(Math.floor(rect.w));
    const h = Math.abs(Math.floor(rect.h));
    if (w < 4 || h < 4) return;

    const imgData = ctx.getImageData(x, y, w, h);
    const data = imgData.data;

    for (let by = 0; by < h; by += blockSize) {
      for (let bx = 0; bx < w; bx += blockSize) {
        let r = 0,
          g = 0,
          b = 0,
          count = 0;
        const bw = Math.min(blockSize, w - bx);
        const bh = Math.min(blockSize, h - by);

        for (let py = 0; py < bh; py++) {
          for (let px = 0; px < bw; px++) {
            const idx = ((by + py) * w + (bx + px)) * 4;
            r += data[idx];
            g += data[idx + 1];
            b += data[idx + 2];
            count++;
          }
        }
        r = Math.round(r / count);
        g = Math.round(g / count);
        b = Math.round(b / count);

        for (let py = 0; py < bh; py++) {
          for (let px = 0; px < bw; px++) {
            const idx = ((by + py) * w + (bx + px)) * 4;
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
          }
        }
      }
    }
    ctx.putImageData(imgData, x, y);
  }

  function redraw(
    img: HTMLImageElement,
    allBoxes: Rect[],
    preview: Rect | null,
    blockSize: number
  ) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    for (const box of allBoxes) {
      pixelateRegion(ctx, box, blockSize);
    }
    if (preview) {
      pixelateRegion(ctx, preview, blockSize);
      ctx.save();
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = Math.max(2, Math.round(canvas.width / 300));
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(preview.x, preview.y, preview.w, preview.h);
      ctx.restore();
    }
  }

  if (!imageUrl) return null;

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    setDragStart(pt);
    setCurrentRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!dragStart) return;
    const pt = getPoint(e);
    setCurrentRect({
      x: dragStart.x,
      y: dragStart.y,
      w: pt.x - dragStart.x,
      h: pt.y - dragStart.y,
    });
  }

  function handlePointerUp() {
    if (currentRect && Math.abs(currentRect.w) > 6 && Math.abs(currentRect.h) > 6) {
      setBoxes((prev) => [...prev, currentRect]);
    }
    setDragStart(null);
    setCurrentRect(null);
  }

  async function handleSave() {
    const canvas = canvasRef.current;
    if (!canvas || !imgRef.current) return;
    setSaving(true);
    try {
      // Redraw without dashed selection preview before exporting
      redraw(imgRef.current, boxes, null, pixelSize);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );
      if (!blob) return;

      const fd = new FormData();
      fd.append("file", blob, "redacted.png");
      const res = await fetch("/api/admin/redact-image", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Failed to save redacted image");
        return;
      }
      onSaved(data.url);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-4xl rounded-2xl bg-white text-slate-900 shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-900 text-white">
          <div className="flex items-center gap-2 font-bold">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            Photo Privacy Blur Tool — Drag boxes over faces, uniforms, or signs
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <label className="text-xs font-bold text-slate-600">
              Blur Strength: {pixelSize}px
            </label>
            <input
              type="range"
              min={8}
              max={42}
              value={pixelSize}
              onChange={(e) => setPixelSize(Number(e.target.value))}
              className="w-32 accent-indigo-600"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBoxes((b) => b.slice(0, -1))}
              disabled={boxes.length === 0}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 flex items-center gap-1"
            >
              <Undo2 className="w-3.5 h-3.5" /> Undo Box
            </button>
            <button
              type="button"
              onClick={() => setBoxes([])}
              disabled={boxes.length === 0}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        </div>

        <div className="p-4 bg-slate-200 overflow-auto flex-1 flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="max-w-full max-h-[60vh] object-contain rounded-xl shadow-lg cursor-crosshair touch-none bg-white"
          />
        </div>

        <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Saves a separate redacted copy for the public space. Original LAN photo stays untouched.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              {saving ? "Saving..." : "Save Redacted Photo"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
