import type { AnnotationMode } from '../../pages/AnnotationPage';
import './AnnotationToolbar.css';

export type ToolId = 'select' | 'peak' | 'interval' | 'bbox' | 'polygon';

const SIGNAL_TOOLS: { id: ToolId; label: string; ariaLabel: string }[] = [
  { id: 'select', label: 'Select', ariaLabel: 'Select or pan' },
  { id: 'peak', label: 'Peak', ariaLabel: 'Mark peak on signal' },
  { id: 'interval', label: 'Interval', ariaLabel: 'Select time interval' },
];

const IMAGE_TOOLS: { id: ToolId; label: string; ariaLabel: string }[] = [
  { id: 'select', label: 'Select', ariaLabel: 'Select or pan' },
  { id: 'bbox', label: 'Bounding box', ariaLabel: 'Draw bounding box' },
  { id: 'polygon', label: 'Polygon', ariaLabel: 'Draw polygon region' },
];

interface AnnotationToolbarProps {
  mode: AnnotationMode;
  activeTool: string;
  onToolChange: (tool: string) => void;
  currentLabel: string;
  onLabelChange: (label: string) => void;
}

export function AnnotationToolbar({
  mode,
  activeTool,
  onToolChange,
  currentLabel,
  onLabelChange,
}: AnnotationToolbarProps) {
  const tools = mode === 'signal' ? SIGNAL_TOOLS : IMAGE_TOOLS;

  return (
    <div className="annotation-toolbar" role="toolbar" aria-label="Annotation tools">
      <div className="toolbar-section">
        <span className="toolbar-label">Tool</span>
        <div className="tool-group" role="group" aria-label="Drawing tool">
          {tools.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tool-btn ${activeTool === t.id ? 'active' : ''}`}
              aria-pressed={activeTool === t.id}
              aria-label={t.ariaLabel}
              title={t.label}
              onClick={() => onToolChange(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="toolbar-section">
        <label className="toolbar-label" htmlFor="annotation-label">
          Label
        </label>
        <input
          id="annotation-label"
          type="text"
          className="toolbar-input"
          placeholder="Optional label"
          value={currentLabel}
          onChange={(e) => onLabelChange(e.target.value)}
          aria-label="Annotation label"
        />
      </div>
    </div>
  );
}
