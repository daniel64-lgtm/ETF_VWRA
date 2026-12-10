// Wrapper mit Maximieren-Knopf für grosse Diagramme.
// Die Maximalansicht ist ein Vollbild-Dialog, der mit Esc schliesst
// und den Body-Scroll sperrt.

import { useEffect, useId, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, X } from 'lucide-react';
import { cn } from '../utils/cn';

interface ExpandableProps {
  children: ReactNode;
  /** Titel in der Maximalansicht. */
  title?: string;
  /** Zusätzliche Klasse für den äusseren Wrapper. */
  className?: string;
  /** Knopf visuell hervorheben? */
  withLabel?: boolean;
}

export default function Expandable({ children, title = 'Diagramm', className, withLabel = false }: ExpandableProps) {
  const [open, setOpen] = useState(false);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey, true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  return (
    <div className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn('btn-icon no-print absolute right-3 top-3 z-20', withLabel && 'w-auto px-3 gap-1.5')}
        aria-label={`${title} maximieren`}
        title="Maximieren (Vollbild, Esc schliesst)"
      >
        <Maximize2 size={15} strokeWidth={1.7} />
        {withLabel && <span className="text-xs font-semibold">Maximieren</span>}
      </button>

      {children}

      {open &&
        createPortal(
          <div
            className="maximize-overlay no-print fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
          >
            <div className="absolute inset-0 bg-[rgba(8,11,20,0.62)] backdrop-blur-sm" onClick={() => setOpen(false)} />
            <div className="card card-pad relative z-10 flex max-h-[94vh] w-full max-w-6xl flex-col overflow-auto thin-scroll">
              <div className="mb-3 flex items-start justify-between gap-4 pr-12">
                <h3 id={titleId} className="font-display text-xl font-bold sm:text-2xl">
                  {title}
                </h3>
                <button type="button" className="btn-icon" onClick={() => setOpen(false)} aria-label="Maximalansicht schliessen">
                  <X size={17} strokeWidth={1.7} />
                </button>
              </div>
              <div className="min-h-[60vh] flex-1">{children}</div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
