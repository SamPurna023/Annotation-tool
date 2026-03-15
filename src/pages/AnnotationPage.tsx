import { useState } from 'react';
import { useAnnotations } from '../hooks/useAnnotations';
import { AnnotationToolbar } from '../components/annotation/AnnotationToolbar';
import { AnnotationList } from '../components/annotation/AnnotationList';
import { SignalViewer } from '../components/signal-viewer/SignalViewer';
import { ImageViewer } from '../components/image-viewer/ImageViewer';
import { isSignalAnnotation, isImageAnnotation } from '../types/annotations';
import './AnnotationPage.css';

export type AnnotationMode = 'signal' | 'image';

export function AnnotationPage() {
  const [mode, setMode] = useState<AnnotationMode>('signal');
  const [activeTool, setActiveTool] = useState<string>('select');
  const [currentLabel, setCurrentLabel] = useState('');
  const annotationState = useAnnotations([]);

  const signalAnnotations = annotationState.annotations.filter(isSignalAnnotation);
  const imageAnnotations = annotationState.annotations.filter(isImageAnnotation);

  return (
    <div className="annotation-page" role="main" aria-label="Annotation workspace">
      <header className="annotation-header">
        <h1>Collaborative Annotation Platform</h1>
        <div className="mode-switch" role="tablist" aria-label="Annotation mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signal'}
            aria-controls="annotation-content"
            id="tab-signal"
            className={mode === 'signal' ? 'active' : ''}
            onClick={() => setMode('signal')}
          >
            Signal
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'image'}
            aria-controls="annotation-content"
            id="tab-image"
            className={mode === 'image' ? 'active' : ''}
            onClick={() => setMode('image')}
          >
            Image
          </button>
        </div>
      </header>

      <div className="annotation-workspace">
        <aside className="annotation-sidebar">
          <AnnotationToolbar
            mode={mode}
            activeTool={activeTool}
            onToolChange={setActiveTool}
            currentLabel={currentLabel}
            onLabelChange={setCurrentLabel}
          />
          <AnnotationList
            annotations={annotationState.annotations}
            onDelete={annotationState.remove}
            onUpdateLabel={(id, label) => annotationState.update(id, { label })}
          />
        </aside>

        <div
          id="annotation-content"
          className="annotation-content"
          role="tabpanel"
          aria-labelledby={mode === 'signal' ? 'tab-signal' : 'tab-image'}
        >
          {mode === 'signal' && (
            <SignalViewer
              annotations={signalAnnotations}
              activeTool={activeTool}
              currentLabel={currentLabel}
              onAddAnnotation={annotationState.add}
              onRemoveAnnotation={annotationState.remove}
              onClearAnnotations={() => annotationState.setAnnotations(imageAnnotations)}
            />
          )}
          {mode === 'image' && (
            <ImageViewer
              annotations={imageAnnotations}
              activeTool={activeTool}
              currentLabel={currentLabel}
              onAddAnnotation={annotationState.add}
              onRemoveAnnotation={annotationState.remove}
              onClearAnnotations={() => annotationState.setAnnotations(signalAnnotations)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
