import { useState, useCallback } from 'react';
import type { Annotation } from '../types/annotations';

function generateId(): string {
  return crypto.randomUUID?.() ?? `ann-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function withTimestamps<T extends Annotation>(a: T): T {
  const now = Date.now();
  return {
    ...a,
    createdAt: (a as Annotation & { createdAt?: number }).createdAt ?? now,
    updatedAt: now,
  };
}

export function useAnnotations(initial: Annotation[] = []) {
  const [annotations, setAnnotations] = useState<Annotation[]>(initial);

  const add = useCallback((annotation: Omit<Annotation, 'id'> & { id?: string }) => {
    const id = annotation.id ?? generateId();
    const withId = { ...annotation, id } as Annotation;
    setAnnotations((prev) => [...prev, withTimestamps(withId)]);
    return id;
  }, []);

  const update = useCallback((id: string, patch: Partial<Annotation>) => {
    setAnnotations((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a;
        const next = { ...a, ...patch, id: a.id };
        return withTimestamps(next as Annotation);
      })
    );
  }, []);

  const remove = useCallback((id: string) => {
    setAnnotations((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const clear = useCallback(() => {
    setAnnotations([]);
  }, []);

  const setAll = useCallback((next: Annotation[]) => {
    setAnnotations(next);
  }, []);

  return {
    annotations,
    add,
    update,
    remove,
    clear,
    setAnnotations: setAll,
  };
}

export type UseAnnotationsReturn = ReturnType<typeof useAnnotations>;
