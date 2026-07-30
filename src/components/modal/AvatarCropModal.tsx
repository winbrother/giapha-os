"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ZoomIn, ZoomOut, RotateCcw, Check, Move } from "lucide-react";

interface AvatarCropModalProps {
  isOpen: boolean;
  imageSrc: string | null;
  onClose: () => void;
  onCropComplete: (croppedFile: File, croppedPreviewUrl: string) => void;
}

const CROP_SIZE = 280; // Size of the crop frame in pixels inside modal
const OUTPUT_SIZE = 512; // Exported canvas resolution (512x512)

export default function AvatarCropModal({
  isOpen,
  imageSrc,
  onClose,
  onCropComplete,
}: AvatarCropModalProps) {
  const [imgElement, setImgElement] = useState<HTMLImageElement | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  const [minScale, setMinScale] = useState(1);
  const [zoomFactor, setZoomFactor] = useState(1); // 1.0 to 3.0
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ mouseX: number; mouseY: number; posX: number; posY: number }>({
    mouseX: 0,
    mouseY: 0,
    posX: 0,
    posY: 0,
  });

  const cropContainerRef = useRef<HTMLDivElement>(null);

  // Helper to clamp positions so image ALWAYS covers the crop area (no black/blank areas)
  const clampPosition = useCallback(
    (x: number, y: number, scale: number, nw: number, nh: number) => {
      const dw = nw * scale;
      const dh = nh * scale;

      // Min bounds ensure right/bottom edges don't pull inside the crop box
      const minX = CROP_SIZE - dw;
      const minY = CROP_SIZE - dh;

      // Max bounds ensure left/top edges don't pull inside the crop box
      const clampedX = Math.min(0, Math.max(minX, x));
      const clampedY = Math.min(0, Math.max(minY, y));

      return { x: clampedX, y: clampedY };
    },
    []
  );

  // Reset and load image when imageSrc or isOpen changes
  useEffect(() => {
    if (!isOpen || !imageSrc) {
      setImgElement(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const nw = img.naturalWidth;
      const nh = img.naturalHeight;
      setNaturalSize({ width: nw, height: nh });
      setImgElement(img);

      // Minimum scale so image covers CROP_SIZE x CROP_SIZE completely
      const baseMinScale = Math.max(CROP_SIZE / nw, CROP_SIZE / nh);
      setMinScale(baseMinScale);
      setZoomFactor(1);

      // Center initial crop position
      const initialScale = baseMinScale;
      const initX = (CROP_SIZE - nw * initialScale) / 2;
      const initY = (CROP_SIZE - nh * initialScale) / 2;

      // Clamp initial position
      const clamped = clampPosition(initX, initY, initialScale, nw, nh);
      setPosition(clamped);
    };
    img.src = imageSrc;
  }, [isOpen, imageSrc, clampPosition]);

  // Current effective scale
  const currentScale = minScale * zoomFactor;

  // Handle Zoom change (maintaining center focus)
  const handleZoomChange = (newZoomFactor: number) => {
    if (!imgElement || naturalSize.width === 0) return;

    const clampedZoom = Math.min(3, Math.max(1, newZoomFactor));
    const oldScale = currentScale;
    const newScale = minScale * clampedZoom;
    const scaleRatio = newScale / oldScale;

    // Scale position relative to center of crop frame (CROP_SIZE / 2)
    const center = CROP_SIZE / 2;
    const rawX = center - (center - position.x) * scaleRatio;
    const rawY = center - (center - position.y) * scaleRatio;

    const clamped = clampPosition(
      rawX,
      rawY,
      newScale,
      naturalSize.width,
      naturalSize.height
    );

    setZoomFactor(clampedZoom);
    setPosition(clamped);
  };

  // Mouse / Touch Dragging Handlers
  const handlePointerDown = (clientX: number, clientY: number) => {
    if (!imgElement) return;
    setIsDragging(true);
    dragStartRef.current = {
      mouseX: clientX,
      mouseY: clientY,
      posX: position.x,
      posY: position.y,
    };
  };

  const handlePointerMove = (clientX: number, clientY: number) => {
    if (!isDragging || !imgElement) return;
    const dx = clientX - dragStartRef.current.mouseX;
    const dy = clientY - dragStartRef.current.mouseY;

    const newX = dragStartRef.current.posX + dx;
    const newY = dragStartRef.current.posY + dy;

    const clamped = clampPosition(
      newX,
      newY,
      currentScale,
      naturalSize.width,
      naturalSize.height
    );

    setPosition(clamped);
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  // Mouse wheel zoom support
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    handleZoomChange(zoomFactor + delta);
  };

  // Reset positioning to center
  const handleReset = () => {
    if (!imgElement) return;
    setZoomFactor(1);
    const initX = (CROP_SIZE - naturalSize.width * minScale) / 2;
    const initY = (CROP_SIZE - naturalSize.height * minScale) / 2;
    const clamped = clampPosition(
      initX,
      initY,
      minScale,
      naturalSize.width,
      naturalSize.height
    );
    setPosition(clamped);
  };

  // Canvas Crop Export
  const handleCropConfirm = () => {
    if (!imgElement || naturalSize.width === 0) return;

    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    // Calculate sub-rectangle of original image corresponding to crop frame
    // position.x is negative offset from left of crop box
    const srcX = -position.x / currentScale;
    const srcY = -position.y / currentScale;
    const srcW = CROP_SIZE / currentScale;
    const srcH = CROP_SIZE / currentScale;

    // Smooth rendering quality
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    ctx.drawImage(
      imgElement,
      srcX,
      srcY,
      srcW,
      srcH,
      0,
      0,
      OUTPUT_SIZE,
      OUTPUT_SIZE
    );

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const croppedFile = new File([blob], "avatar.jpg", {
          type: "image/jpeg",
          lastModified: Date.now(),
        });
        const previewUrl = URL.createObjectURL(blob);
        onCropComplete(croppedFile, previewUrl);
        onClose();
      },
      "image/jpeg",
      0.92
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-stone-900/60 backdrop-blur-md"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: "spring", duration: 0.3 }}
            className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden z-10 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-stone-50/50">
              <h3 className="text-lg font-semibold text-stone-900 font-serif">
                Cắt & Chỉnh ảnh đại diện
              </h3>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-200/50 rounded-full transition-colors"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-6 flex flex-col items-center gap-5">
              <p className="text-xs text-stone-500 text-center flex items-center gap-1.5">
                <Move className="size-3.5 text-stone-400" />
                Kéo ảnh để di chuyển hoặc dùng thanh cuộn để phóng to / thu nhỏ.
              </p>

              {/* Crop Frame Workspace */}
              <div
                ref={cropContainerRef}
                onWheel={handleWheel}
                onMouseDown={(e) => handlePointerDown(e.clientX, e.clientY)}
                onMouseMove={(e) => handlePointerMove(e.clientX, e.clientY)}
                onMouseUp={handlePointerUp}
                onMouseLeave={handlePointerUp}
                onTouchStart={(e) => {
                  if (e.touches.length === 1) {
                    handlePointerDown(e.touches[0].clientX, e.touches[0].clientY);
                  }
                }}
                onTouchMove={(e) => {
                  if (e.touches.length === 1) {
                    handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
                  }
                }}
                onTouchEnd={handlePointerUp}
                style={{ width: CROP_SIZE, height: CROP_SIZE }}
                className={`relative rounded-2xl overflow-hidden bg-stone-900 select-none touch-none border-2 border-amber-500/40 shadow-inner cursor-grab ${
                  isDragging ? "cursor-grabbing" : ""
                }`}
              >
                {/* Image layer */}
                {imageSrc && (
                  <img
                    src={imageSrc}
                    alt="Source preview"
                    draggable={false}
                    style={{
                      width: `${naturalSize.width * currentScale}px`,
                      height: `${naturalSize.height * currentScale}px`,
                      transform: `translate3d(${position.x}px, ${position.y}px, 0px)`,
                      maxWidth: "none",
                      maxHeight: "none",
                    }}
                    className="absolute top-0 left-0 transition-transform duration-75 ease-out"
                  />
                )}

                {/* Circular Crop Overlay Mask */}
                <div className="absolute inset-0 pointer-events-none">
                  {/* Outer Dimmed Overlay with circular cut-out */}
                  <div
                    className="w-full h-full rounded-full ring-[9999px] ring-stone-900/65 shadow-[inset_0_0_12px_rgba(0,0,0,0.5)] border-2 border-white/80"
                  />
                </div>
              </div>

              {/* Zoom & Reset Controls */}
              <div className="w-full bg-stone-50 p-3.5 rounded-2xl border border-stone-200/80 flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs text-stone-600 font-medium">
                  <span className="flex items-center gap-1">
                    <ZoomIn className="size-3.5 text-stone-400" /> Phóng to / Thu nhỏ
                  </span>
                  <span>{Math.round(zoomFactor * 100)}%</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleZoomChange(zoomFactor - 0.2)}
                    disabled={zoomFactor <= 1}
                    className="p-1.5 text-stone-600 hover:text-stone-900 hover:bg-stone-200/60 rounded-lg transition-colors disabled:opacity-30"
                  >
                    <ZoomOut className="size-4" />
                  </button>

                  <input
                    type="range"
                    min="1"
                    max="3"
                    step="0.02"
                    value={zoomFactor}
                    onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
                    className="flex-1 accent-amber-600 h-1.5 bg-stone-200 rounded-lg cursor-pointer"
                  />

                  <button
                    type="button"
                    onClick={() => handleZoomChange(zoomFactor + 0.2)}
                    disabled={zoomFactor >= 3}
                    className="p-1.5 text-stone-600 hover:text-stone-900 hover:bg-stone-200/60 rounded-lg transition-colors disabled:opacity-30"
                  >
                    <ZoomIn className="size-4" />
                  </button>

                  <button
                    type="button"
                    title="Đặt lại vị trí ban đầu"
                    onClick={handleReset}
                    className="p-1.5 ml-1 text-stone-500 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors border border-stone-200/60"
                  >
                    <RotateCcw className="size-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-3 px-6 py-4 bg-stone-50/80 border-t border-stone-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-stone-600 hover:text-stone-900 bg-white border border-stone-200 hover:bg-stone-50 rounded-xl transition-colors shadow-xs"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleCropConfirm}
                className="flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-stone-900 hover:bg-stone-800 rounded-xl transition-colors shadow-sm"
              >
                <Check className="size-4 text-amber-400" />
                Áp dụng
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
