import type { Annotation } from '../../types/annotations';
import { isPeak, isInterval, isBbox, isPolygon } from '../../types/annotations';
import './AnnotationList.css';

function formatAnnotationSummary(a: Annotation): string {
  if (isPeak(a)) return `Peak @ t=${a.time.toFixed(2)}`;
  if (isInterval(a)) return `Interval [${a.startTime.toFixed(2)}–${a.endTime.toFixed(2)}]`;
  if (isBbox(a)) return `Box (${a.x.toFixed(0)}, ${a.y.toFixed(0)})`;
  if (isPolygon(a)) return `Polygon (${a.points.length} points)`;
  return (a as Annotation).type;
}

interface AnnotationListProps {
  annotations: Annotation[];
  onSelect?: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdateLabel: (id: string, label: string) => void;
}

export function AnnotationList({
  annotations,
  onDelete,
  onUpdateLabel,
}: AnnotationListProps) {
  if (annotations.length === 0) {
    return (
      <div className="annotation-list empty" aria-live="polite">
        <p>No annotations yet.</p>
      </div>
    );
  }

  return (
    <div className="annotation-list" role="list" aria-label="Annotations">
      {annotations.map((a) => (
        <div
          key={a.id}
          className="annotation-list-item"
          role="listitem"
          data-annotation-id={a.id}
        >
          <span className="annotation-type">{a.type}</span>
          <span className="annotation-summary">{formatAnnotationSummary(a)}</span>
          {a.label != null && a.label !== '' && (
            <span className="annotation-label">{a.label}</span>
          )}
          <div className="annotation-actions">
            <input
              type="text"
              className="annotation-list-label-input"
              placeholder="Label"
              defaultValue={a.label ?? ''}
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v !== (a.label ?? '')) onUpdateLabel(a.id, v);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
              }}
              aria-label={`Edit label for ${a.type} annotation`}
            />
            <button
              type="button"
              className="annotation-delete-btn"
              aria-label={`Delete ${a.type} annotation`}
              title="Delete"
              onClick={() => onDelete(a.id)}
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
