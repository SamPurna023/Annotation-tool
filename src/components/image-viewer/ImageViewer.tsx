import { useRef, useState, useCallback, useEffect } from 'react';
import { Stage, Layer, Image as KonvaImage, Line, Rect } from 'react-konva';
import type Konva from 'konva';
import type { ImageAnnotation, BboxAnnotation, PolygonAnnotation } from '../../types/annotations';
import './ImageViewer.css';

interface ImageViewerProps {
  annotations: ImageAnnotation[];
  activeTool: string;
  currentLabel: string;
  onAddAnnotation: (a: Omit<ImageAnnotation, 'id'> & { id?: string }) => string;
  onRemoveAnnotation: (id: string) => void;
  onClearAnnotations: () => void;
}

export function ImageViewer({
  annotations,
  activeTool,
  currentLabel,
  onAddAnnotation,
  onClearAnnotations,
}: ImageViewerProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageElement, setImageElement] = useState<HTMLImageElement | null>(null);
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null);
  const [stageScale, setStageScale] = useState(1);
  const [stagePos, setStagePos] = useState({ x: 0, y: 0 });
  const [drawing, setDrawing] = useState<
    | { type: 'bbox'; x: number; y: number; w: number; h: number }
    | { type: 'polygon'; points: number[] }
    | null
  >(null);
  const stageRef = useRef<Konva.Stage>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ width: 800, height: 500 });

  const safeStageWidth = Math.max(1, stageSize.width);
  const safeStageHeight = Math.max(1, stageSize.height);

  useEffect(() => {
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [imageUrl]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const w = el.clientWidth || 800;
      const h = el.clientHeight || 500;
      setStageSize({ width: w, height: h });
    };
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    updateSize();
    return () => ro.disconnect();
  }, [imageUrl, imageSize]);

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      setImageUrl(url);
      setImageSize(null);
      setImageElement(null);
      const img = new window.Image();
      img.onload = () => {
        setImageElement(img);
        setImageSize({ width: img.width, height: img.height });
        onClearAnnotations();
      };
      img.src = url;
      e.target.value = '';
    },
    [imageUrl, onClearAnnotations]
  );

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const stage = stageRef.current;
    const container = containerRef.current;
    if (!stage || !container) return;
    const oldScale = stage.scaleX();
    const rect = container.getBoundingClientRect();
    const pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const scaleBy = 1.1;
    const newScale = e.deltaY > 0 ? oldScale / scaleBy : oldScale * scaleBy;
    const s = Math.max(0.2, Math.min(5, newScale));
    setStageScale(s);
    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };
    const newPos = {
      x: pointer.x - mousePointTo.x * s,
      y: pointer.y - mousePointTo.y * s,
    };
    setStagePos(newPos);
  }, []);

  const handleStageMouseDown = useCallback(
    (_ev: Konva.KonvaEventObject<MouseEvent>) => {
      if (!imageSize) return;
      const stage = stageRef.current;
      if (!stage) return;
      const pos = stage.getPointerPosition();
      if (!pos) return;
      const stageBox = stage.getStage()?.container().getBoundingClientRect();
      if (!stageBox) return;
      const x = (pos.x - stage.x()) / stageScale;
      const y = (pos.y - stage.y()) / stageScale;
      if (activeTool === 'bbox') {
        setDrawing({ type: 'bbox', x, y, w: 0, h: 0 });
      }
      if (activeTool === 'polygon') {
        setDrawing((prev) => {
          const pts = prev?.type === 'polygon' ? [...prev.points, x, y] : [x, y];
          return { type: 'polygon', points: pts };
        });
      }
    },
    [imageSize, stageScale, activeTool]
  );

  const handleStageMouseMove = useCallback(
    (_ev: Konva.KonvaEventObject<MouseEvent>) => {
      if (!drawing || drawing.type !== 'bbox') return;
      const stage = stageRef.current;
      if (!stage) return;
      const pos = stage.getPointerPosition();
      if (!pos) return;
      const x = (pos.x - stage.x()) / stageScale;
      const y = (pos.y - stage.y()) / stageScale;
      setDrawing({
        type: 'bbox',
        x: drawing.x,
        y: drawing.y,
        w: x - drawing.x,
        h: y - drawing.y,
      });
    },
    [drawing, stageScale]
  );

  const handleStageMouseUp = useCallback(
    (_ev: Konva.KonvaEventObject<MouseEvent>) => {
      if (drawing?.type === 'bbox') {
        const { x, y, w, h } = drawing;
        const nx = w < 0 ? x + w : x;
        const ny = h < 0 ? y + h : y;
        const nw = Math.abs(w);
        const nh = Math.abs(h);
        if (nw > 2 && nh > 2) {
          onAddAnnotation({
            type: 'bbox',
            x: nx,
            y: ny,
            width: nw,
            height: nh,
            label: currentLabel || undefined,
          } as BboxAnnotation);
        }
        setDrawing(null);
      }
    },
    [drawing, currentLabel, onAddAnnotation]
  );

  const closePolygon = useCallback(() => {
    if (drawing?.type === 'polygon' && drawing.points.length >= 6) {
      onAddAnnotation({
        type: 'polygon',
        points: (() => {
          const p: Array<{ x: number; y: number }> = [];
          for (let i = 0; i < drawing.points.length; i += 2) {
            p.push({ x: drawing.points[i], y: drawing.points[i + 1] });
          }
          return p;
        })(),
        label: currentLabel || undefined,
      } as PolygonAnnotation);
    }
    setDrawing(null);
  }, [drawing, currentLabel, onAddAnnotation]);

  const bboxAnnotations = annotations.filter((a): a is BboxAnnotation => a.type === 'bbox');
  const polygonAnnotations = annotations.filter((a): a is PolygonAnnotation => a.type === 'polygon');

  return (
    <div className="image-viewer">
      <div className="image-viewer-toolbar">
        <label className="file-label">
          <span className="file-label-text">Load image</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            aria-label="Load image file"
          />
        </label>
        {activeTool === 'polygon' && drawing?.type === 'polygon' && drawing.points.length >= 6 && (
          <button type="button" className="close-polygon-btn" onClick={closePolygon}>
            Close polygon
          </button>
        )}
      </div>
      {!imageUrl || !imageSize ? (
        <div className="image-viewer-placeholder">
          Load an image (PNG, JPEG, etc.) to annotate.
        </div>
      ) : (
        <div
          ref={containerRef}
          className="image-stage-wrap"
          onWheel={(e) => handleWheel(e)}
          style={{ cursor: activeTool === 'select' ? 'grab' : 'crosshair' }}
        >
          <Stage
            ref={stageRef}
            width={safeStageWidth}
            height={safeStageHeight}
            scaleX={stageScale}
            scaleY={stageScale}
            x={stagePos.x}
            y={stagePos.y}
            draggable={activeTool === 'select'}
            onMouseDown={handleStageMouseDown}
            onMouseMove={handleStageMouseMove}
            onMouseUp={handleStageMouseUp}
            onDragEnd={(e) => {
              const stage = e.target;
              setStagePos({ x: stage.x(), y: stage.y() });
            }}
          >
            <Layer>
              {imageElement && (
                <KonvaImage
                  image={imageElement}
                  width={imageSize!.width}
                  height={imageSize!.height}
                  listening={false}
                />
              )}
              {bboxAnnotations.map((a) => (
                <Rect
                  key={a.id}
                  x={a.x}
                  y={a.y}
                  width={a.width}
                  height={a.height}
                  stroke="var(--accent)"
                  strokeWidth={2 / stageScale}
                  fill="transparent"
                  listening={false}
                />
              ))}
              {polygonAnnotations.map((a) => (
                <Line
                  key={a.id}
                  points={a.points.flatMap((p) => [p.x, p.y])}
                  closed
                  stroke="var(--accent)"
                  strokeWidth={2 / stageScale}
                  fill="rgba(170, 59, 255, 0.1)"
                  listening={false}
                />
              ))}
              {drawing?.type === 'bbox' && (
                <Rect
                  x={drawing.w < 0 ? drawing.x + drawing.w : drawing.x}
                  y={drawing.h < 0 ? drawing.y + drawing.h : drawing.y}
                  width={Math.abs(drawing.w)}
                  height={Math.abs(drawing.h)}
                  stroke="var(--accent)"
                  strokeWidth={2 / stageScale}
                  dash={[4 / stageScale, 4 / stageScale]}
                  fill="transparent"
                />
              )}
              {drawing?.type === 'polygon' && drawing.points.length >= 2 && (
                <Line
                  points={drawing.points}
                  stroke="var(--accent)"
                  strokeWidth={2 / stageScale}
                  dash={[4 / stageScale, 4 / stageScale]}
                  fill="rgba(170, 59, 255, 0.1)"
                />
              )}
            </Layer>
          </Stage>
        </div>
      )}
    </div>
  );
}
