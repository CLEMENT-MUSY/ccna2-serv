import React, { useState } from 'react';
import { CheckCircle2, GripVertical, RotateCcw, X, XCircle } from 'lucide-react';
import type { DragDropPlacements, DragDropSpec } from '../types';

interface DragDropWidgetProps {
  spec: DragDropSpec;
  placements: DragDropPlacements;
  onChange: (next: DragDropPlacements) => void;
  disabled?: boolean;
  showResult?: boolean;
}

export const DragDropWidget: React.FC<DragDropWidgetProps> = ({
  spec,
  placements,
  onChange,
  disabled = false,
  showResult = false,
}) => {
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);

  const placedSet = new Set(Object.values(placements).flat());
  const availableItems = spec.items.filter((item) => !placedSet.has(item));

  const placeItem = (item: string, targetId: string) => {
    if (disabled) return;
    const target = spec.targets.find((t) => t.id === targetId);
    if (!target) return;

    const next: DragDropPlacements = {};
    for (const t of spec.targets) {
      next[t.id] = (placements[t.id] || []).filter((x) => x !== item);
    }

    const currentInTarget = next[targetId] || [];
    if (target.capacity === 1) {
      next[targetId] = [item];
    } else if (currentInTarget.length < target.capacity) {
      next[targetId] = [...currentInTarget, item];
    } else {
      return;
    }

    onChange(next);
    setSelectedItem(null);
  };

  const removeItem = (targetId: string, item: string) => {
    if (disabled) return;
    const next: DragDropPlacements = {
      ...placements,
      [targetId]: (placements[targetId] || []).filter((x) => x !== item),
    };
    onChange(next);
  };

  const resetAll = () => {
    if (disabled) return;
    onChange({});
    setSelectedItem(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>
          Glissez-déposez un élément vers sa cible, ou <strong>cliquez</strong> sur un élément puis sur sa cible (compatible mobile).
        </span>
        {!disabled && placedSet.size > 0 && (
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Réinitialiser
          </button>
        )}
      </div>

      {/* Banque d'éléments à placer */}
      <div className="rounded-xl border border-slate-200 bg-slate-100/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Éléments disponibles ({availableItems.length})
        </div>
        {availableItems.length === 0 ? (
          <p className="text-xs italic text-slate-400 dark:text-slate-500">
            Tous les éléments ont été placés. Cliquez sur un élément placé pour le retirer.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {availableItems.map((item) => {
              const isSelected = selectedItem === item;
              return (
                <button
                  key={item}
                  type="button"
                  draggable={!disabled}
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', item);
                    setSelectedItem(item);
                  }}
                  onClick={() => {
                    if (disabled) return;
                    setSelectedItem(isSelected ? null : item);
                  }}
                  disabled={disabled}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-left text-sm font-medium transition ${
                    isSelected
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 ring-2 ring-cyan-500/30 dark:text-cyan-300'
                      : 'border-slate-300 bg-white text-slate-800 hover:border-cyan-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-cyan-500/60'
                  } ${disabled ? 'cursor-default opacity-70' : 'cursor-grab active:cursor-grabbing'}`}
                >
                  <GripVertical className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>{item}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Zones cibles */}
      <div className={spec.mode === 'group' ? 'grid gap-3 md:grid-cols-2' : 'space-y-2.5'}>
        {spec.targets.map((target) => {
          const placed = placements[target.id] || [];
          const expectedSorted = [...target.expected].sort();
          const placedSorted = [...placed].sort();
          const isTargetCorrect =
            expectedSorted.length === placedSorted.length &&
            expectedSorted.every((v, idx) => v === placedSorted[idx]);

          const isHovering = dragOverTarget === target.id;
          const canAcceptClick = !disabled && Boolean(selectedItem);

          let borderClass = 'border-slate-200 dark:border-slate-800';
          let bgClass = 'bg-white dark:bg-slate-900/80';
          if (showResult) {
            if (isTargetCorrect) {
              borderClass = 'border-emerald-500/60';
              bgClass = 'bg-emerald-50/70 dark:bg-emerald-950/25';
            } else {
              borderClass = 'border-rose-500/60';
              bgClass = 'bg-rose-50/70 dark:bg-rose-950/25';
            }
          } else if (isHovering || canAcceptClick) {
            borderClass = 'border-cyan-500/70 border-dashed';
            bgClass = isHovering ? 'bg-cyan-500/10' : 'bg-white dark:bg-slate-900';
          }

          return (
            <div
              key={target.id}
              onDragOver={(e) => {
                if (disabled) return;
                e.preventDefault();
                setDragOverTarget(target.id);
              }}
              onDragLeave={() => setDragOverTarget(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverTarget(null);
                const item = e.dataTransfer.getData('text/plain') || selectedItem;
                if (item) placeItem(item, target.id);
              }}
              onClick={() => {
                if (selectedItem && !disabled) {
                  placeItem(selectedItem, target.id);
                }
              }}
              className={`rounded-xl border p-3.5 transition ${borderClass} ${bgClass} ${
                canAcceptClick ? 'cursor-pointer hover:bg-cyan-500/5' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {target.label}
                </div>
                {showResult ? (
                  isTargetCorrect ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                  )
                ) : (
                  <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {placed.length}/{target.capacity}
                  </span>
                )}
              </div>

              <div className="mt-2.5 flex min-h-[38px] flex-wrap items-center gap-2 rounded-lg border border-dashed border-slate-300/80 bg-slate-50/70 p-2 dark:border-slate-700/80 dark:bg-slate-950/50">
                {placed.length === 0 ? (
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    {selectedItem
                      ? `Cliquez ici pour placer « ${selectedItem} »`
                      : 'Déposez ici (ou laissez vide si non utilisé)'}
                  </span>
                ) : (
                  placed.map((item) => {
                    const itemRight = showResult && target.expected.includes(item);
                    const itemWrong = showResult && !target.expected.includes(item);
                    return (
                      <span
                        key={item}
                        draggable={!disabled}
                        onDragStart={(e) => {
                          e.stopPropagation();
                          e.dataTransfer.setData('text/plain', item);
                          setSelectedItem(item);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                          itemRight
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : itemWrong
                            ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-800 dark:text-cyan-200'
                        }`}
                      >
                        <span>{item}</span>
                        {!disabled && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeItem(target.id, item);
                            }}
                            className="rounded p-0.5 hover:bg-black/10 dark:hover:bg-white/10"
                            title="Retirer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </span>
                    );
                  })
                )}
              </div>

              {showResult && !isTargetCorrect && (
                <div className="mt-2 text-xs text-emerald-700 dark:text-emerald-400">
                  <strong>Attendu :</strong>{' '}
                  {target.expected.length === 0 ? (
                    <span className="italic">Non utilisé (laisser vide)</span>
                  ) : (
                    target.expected.join(' • ')
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
