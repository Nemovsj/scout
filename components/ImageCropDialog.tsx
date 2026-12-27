"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { stripJpegMetadata } from "@/lib/image";
import { useBackClose } from "@/lib/useBackClose";

/**
 * Crop and re-encode a photo before upload.
 *
 * The output is drawn from pixels into a fresh canvas, so EXIF metadata (GPS
 * location, device serial, timestamps) is removed. Cover and avatar crops
 * use fixed aspect ratios and fixed output sizes, which keeps uploads small.
 */
export function ImageCropDialog({
  file,
  aspect,
  title,
  onCancel,
  onDone,
}: {
  file: File;
  /** Width divided by height. 1 for a round avatar, 3 for a wide cover. */
  aspect: number;
  title: string;
  onCancel: () => void;
  onDone: (dataUrl: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const width = aspect >= 2 ? 1200 : 640;
  const height = Math.round(width / aspect);
  const [stageWidth, setStageWidth] = useState(1);

  useEffect(() => {
    let cancelled = false;
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      if (cancelled) return;
      setImage(img);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    img.onerror = () => {
      if (cancelled) return;
      setError("Could not read that photo. Try a different one.");
      URL.revokeObjectURL(url);
    };
    img.src = url;

    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const clamp = useCallback(
    (next: { x: number; y: number }, zoomValue: number) => {
      if (!image) return next;
      const base = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const scale = base * zoomValue;
      const dw = image.naturalWidth * scale;
      const dh = image.naturalHeight * scale;
      const maxX = Math.max(0, (dw - width) / 2);
      const maxY = Math.max(0, (dh - height) / 2);
      return {
        x: Math.min(maxX, Math.max(-maxX, next.x)),
        y: Math.min(maxY, Math.max(-maxY, next.y)),
      };
    },
    [height, image, width],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context || !image) return;

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);

    const base = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const scale = base * zoom;
    const dw = image.naturalWidth * scale;
    const dh = image.naturalHeight * scale;
    const dx = (width - dw) / 2 + offset.x;
    const dy = (height - dh) / 2 + offset.y;

    context.imageSmoothingQuality = "high";
    context.drawImage(image, dx, dy, dw, dh);
  }, [height, image, offset.x, offset.y, width, zoom]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const update = () => setStageWidth(node.clientWidth || 1);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const closeCrop = useBackClose(true, onCancel);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeCrop();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeCrop]);

  function changeZoom(value: number) {
    const nextZoom = Math.min(3, Math.max(1, value));
    setZoom(nextZoom);
    setOffset((current) => clamp(current, nextZoom));
  }

  function onPointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!image) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  }

  function onPointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const ratio = width / stageWidth;
    const next = clamp(
      {
        x: drag.originX + (event.clientX - drag.startX) * ratio,
        y: drag.originY + (event.clientY - drag.startY) * ratio,
      },
      zoom,
    );
    setOffset(next);
  }

  function onPointerUp(event: React.PointerEvent<HTMLCanvasElement>) {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
  }

  function confirm() {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    // WebKit adds a small EXIF block to canvas JPEGs. Drop all metadata
    // segments so the file is clean in every browser.
    onDone(stripJpegMetadata(canvas.toDataURL("image/jpeg", 0.88)));
  }

  return (
    <div
      className="app app-modal fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeCrop();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="app-modal-panel pop-in w-full max-w-[560px] overflow-y-auto rounded-[1.25rem] border app-rule bg-[var(--paper)] p-4 shadow-[var(--shadow-pop)] max-sm:flex max-sm:flex-col sm:p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold text-[var(--ink)]">{title}</h2>
          <button
            type="button"
            onClick={() => closeCrop()}
            aria-label="Close crop dialog"
            className="app-icon-btn -mr-1 -mt-1"
          >
            <X size={17} />
          </button>
        </div>

        <div
          ref={stageRef}
          className="relative mt-4 overflow-hidden rounded-2xl border app-rule bg-[var(--paper-sunken)]"
        >
          {error ? (
            <p className="px-4 py-12 text-center text-[13px] text-[var(--danger)]">
              {error}
            </p>
          ) : (
            <canvas
              ref={canvasRef}
              width={width}
              height={height}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className="block w-full cursor-grab touch-none active:cursor-grabbing"
              style={{ aspectRatio: `${width} / ${height}` }}
            />
          )}
          {aspect === 1 && !error ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/90 ring-offset-0"
              style={{ boxShadow: "0 0 0 999px rgba(20,20,20,0.36)" }}
            />
          ) : null}
        </div>

        {!error ? (
          <>
            <p className="app-faint mt-3 text-[12px]">
              Drag to move. Location data is removed from the saved image.
            </p>
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => changeZoom(zoom - 0.1)}
                className="app-icon-btn border app-rule"
              >
                <Minus size={15} />
              </button>
              <input
                type="range"
                aria-label="Zoom"
                min={1}
                max={3}
                step={0.01}
                value={zoom}
                onChange={(event) => changeZoom(Number(event.target.value))}
                className="h-1.5 flex-1 accent-[var(--ink)]"
              />
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => changeZoom(zoom + 0.1)}
                className="app-icon-btn border app-rule"
              >
                <Plus size={15} />
              </button>
            </div>
          </>
        ) : null}

        <div className="mt-5 flex shrink-0 items-center justify-end gap-2">
          <button type="button" onClick={() => closeCrop()} className="app-btn-quiet">
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={!image || Boolean(error)}
            className="app-btn"
          >
            Use photo
          </button>
        </div>
      </div>
    </div>
  );
}
