import { useRef, useState, useCallback } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceDot,
  ReferenceArea,
  CartesianGrid,
} from 'recharts';
import type { SignalAnnotation, PeakAnnotation, IntervalAnnotation } from '../../types/annotations';
import type { SignalData } from '../../types/signal';
import { toDataPoints } from '../../types/signal';
import { parseSignalFile } from './parseSignalFile';
import './SignalViewer.css';

interface SignalViewerProps {
  annotations: SignalAnnotation[];
  activeTool: string;
  currentLabel: string;
  onAddAnnotation: (a: Omit<SignalAnnotation, 'id'> & { id?: string }) => string;
  onRemoveAnnotation: (id: string) => void;
  onClearAnnotations: () => void;
}

export function SignalViewer({
  annotations,
  activeTool,
  currentLabel,
  onAddAnnotation,
  onClearAnnotations,
}: SignalViewerProps) {
  const [signalData, setSignalData] = useState<SignalData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState<{ time: number; value: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ time: number; value: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const dataPoints = signalData ? toDataPoints(signalData) : [];
  const timeRange = dataPoints.length
    ? { min: dataPoints[0].time, max: dataPoints[dataPoints.length - 1].time }
    : null;
  const valueRange = dataPoints.length
    ? {
        min: Math.min(...dataPoints.map((d) => d.value)),
        max: Math.max(...dataPoints.map((d) => d.value)),
      }
    : null;

  const timeFromX = useCallback(
    (clientX: number): number | null => {
      if (!timeRange || !containerRef.current) return null;
      const rect = containerRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const t = timeRange.min + (x / rect.width) * (timeRange.max - timeRange.min);
      return Math.max(timeRange.min, Math.min(timeRange.max, t));
    },
    [timeRange]
  );

  const valueFromY = useCallback(
    (clientY: number): number | null => {
      if (!valueRange || !containerRef.current) return null;
      const rect = containerRef.current.getBoundingClientRect();
      const y = clientY - rect.top;
      const v = valueRange.max - (y / rect.height) * (valueRange.max - valueRange.min);
      return Math.max(valueRange.min, Math.min(valueRange.max, v));
    },
    [valueRange]
  );

  const findValueAtTime = useCallback(
    (t: number): number => {
      if (!dataPoints.length) return 0;
      let i = 0;
      while (i < dataPoints.length - 1 && dataPoints[i + 1].time < t) i++;
      const a = dataPoints[i];
      const b = dataPoints[i + 1];
      if (!b) return a.value;
      const frac = (t - a.time) / (b.time - a.time);
      return a.value + frac * (b.value - a.value);
    },
    [dataPoints]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setError(null);
      parseSignalFile(file)
        .then((data) => {
          setSignalData(data);
          onClearAnnotations();
        })
        .catch((err) => setError(err instanceof Error ? err.message : 'Failed to parse file'));
      e.target.value = '';
    },
    [onClearAnnotations]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (!timeRange || dataPoints.length === 0) return;
      const t = timeFromX(e.clientX);
      const v = valueFromY(e.clientY);
      if (t == null || v == null) return;
      if (activeTool === 'interval') {
        setDragStart({ time: t, value: findValueAtTime(t) });
        setDragCurrent({ time: t, value: findValueAtTime(t) });
      }
    },
    [timeRange, dataPoints.length, timeFromX, valueFromY, findValueAtTime, activeTool]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (dragStart == null) return;
      const t = timeFromX(e.clientX);
      if (t == null) return;
      setDragCurrent({ time: t, value: findValueAtTime(t) });
    },
    [dragStart, timeFromX, findValueAtTime]
  );

  const handleMouseUp = useCallback(
    (e: React.MouseEvent) => {
      if (activeTool === 'peak' && !dragStart) {
        const t = timeFromX(e.clientX);
        const v = valueFromY(e.clientY);
        if (t != null && v != null) {
          const value = findValueAtTime(t);
          onAddAnnotation({
            type: 'peak',
            time: t,
            value,
            label: currentLabel || undefined,
          } as PeakAnnotation);
        }
      }
      if (activeTool === 'interval' && dragStart && dragCurrent) {
        const start = Math.min(dragStart.time, dragCurrent.time);
        const end = Math.max(dragStart.time, dragCurrent.time);
        if (Math.abs(end - start) > 1e-9) {
          onAddAnnotation({
            type: 'interval',
            startTime: start,
            endTime: end,
            label: currentLabel || undefined,
          } as IntervalAnnotation);
        }
      }
      setDragStart(null);
      setDragCurrent(null);
    },
    [
      activeTool,
      dragStart,
      dragCurrent,
      timeFromX,
      valueFromY,
      findValueAtTime,
      currentLabel,
      onAddAnnotation,
    ]
  );

  const peakAnnotations = annotations.filter((a): a is PeakAnnotation => a.type === 'peak');
  const intervalAnnotations = annotations.filter(
    (a): a is IntervalAnnotation => a.type === 'interval'
  );

  const dragArea =
    dragStart && dragCurrent
      ? { start: Math.min(dragStart.time, dragCurrent.time), end: Math.max(dragStart.time, dragCurrent.time) }
      : null;

  return (
    <div className="signal-viewer" ref={containerRef}>
      <div className="signal-viewer-toolbar">
        <label className="file-label">
          <span className="file-label-text">Load signal (CSV/JSON)</span>
          <input
            type="file"
            accept=".csv,.json,text/csv,application/json"
            onChange={handleFileSelect}
            aria-label="Load signal file"
          />
        </label>
        {error && <p className="signal-error" role="alert">{error}</p>}
      </div>
      {!signalData || dataPoints.length === 0 ? (
        <div className="signal-viewer-placeholder">
          Load a CSV or JSON file to visualize the signal. CSV: two columns (time, value). JSON: <code>{'{"times": [], "values": []}'}</code>
        </div>
      ) : (
        <div
          className="signal-chart-wrap"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => {
            setDragStart(null);
            setDragCurrent(null);
          }}
          role="application"
          aria-label="Signal chart"
        >
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={dataPoints} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="time"
                type="number"
                domain={['dataMin', 'dataMax']}
                stroke="var(--text)"
              />
              <YAxis
                type="number"
                domain={['dataMin', 'dataMax']}
                stroke="var(--text)"
              />
              <Tooltip
                contentStyle={{ background: 'var(--bg)', border: '1px solid var(--border)' }}
                labelFormatter={(t) => `Time: ${Number(t).toFixed(3)}`}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="var(--accent)"
                strokeWidth={1.5}
                dot={false}
                isAnimationActive={false}
              />
              {peakAnnotations.map((p) => (
                <ReferenceDot
                  key={p.id}
                  x={p.time}
                  y={p.value}
                  r={4}
                  fill="var(--accent)"
                  stroke="var(--bg)"
                  strokeWidth={2}
                />
              ))}
              {intervalAnnotations.map((i) => (
                <ReferenceArea
                  key={i.id}
                  x1={i.startTime}
                  x2={i.endTime}
                  fill="var(--accent-bg)"
                  stroke="var(--accent)"
                  strokeOpacity={0.5}
                />
              ))}
              {dragArea && (
                <ReferenceArea
                  x1={dragArea.start}
                  x2={dragArea.end}
                  fill="var(--accent-bg)"
                  stroke="var(--accent)"
                  strokeOpacity={0.8}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
