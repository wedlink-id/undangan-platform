'use client';

import { useEffect, useRef, useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { saveSectionsAction } from '@/features/invitations/dashboard-actions';
import { SECTION_LABEL, completeSectionOrder, isVisible } from '@/lib/sections/editor';
import { isSectionLocked } from '@/lib/plans/gating';
import { useDraftStore } from '@/stores/draft-store';
import type { PlanFeatures } from '@/types/dto';
import type { SectionKey } from '@/types/section-data';

function SortableRow({
  section,
  visible,
  locked,
  onToggle,
}: {
  section: SectionKey;
  visible: boolean;
  locked: boolean;
  onToggle: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section,
    disabled: locked,
  });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={
        isDragging
          ? 'flex items-center gap-2 rounded-xl border border-[#e11d48]/40 bg-white p-2 shadow-lg'
          : 'flex items-center gap-2 rounded-xl border border-black/5 bg-white/70 p-2'
      }
      data-testid={`section-row-${section}`}
    >
      <button
        type="button"
        aria-label={`Pindahkan ${SECTION_LABEL[section].title}`}
        className="text-muted cursor-grab touch-none rounded-lg px-2 py-1 text-sm"
        {...attributes}
        {...listeners}
      >
        ⠿
      </button>

      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold">
          {locked ? '🔒 ' : ''}
          {SECTION_LABEL[section].title}
        </p>
        <p className="text-muted truncate text-[0.65rem]">
          {locked ? 'Terkunci di paket ini' : SECTION_LABEL[section].hint}
        </p>
      </div>

      <label className="flex items-center gap-1 text-[0.65rem]">
        <input
          type="checkbox"
          checked={visible && !locked}
          disabled={locked}
          onChange={onToggle}
          aria-label={`Tampilkan ${SECTION_LABEL[section].title}`}
          className="accent-primary h-4 w-4"
        />
        Tampil
      </label>
    </li>
  );
}

/**
 * Urutan & visibilitas section (dnd-kit, mendukung keyboard: Tab ke handle →
 * Space → panah atas/bawah → Space). Auto-save 600 ms ke `section_order` dan
 * `section_visible`, sekaligus memperbarui draft untuk preview.
 */
export function SectionSortable({
  invitationId,
  features,
  initialOrder,
  initialVisible,
}: {
  invitationId: string;
  features: PlanFeatures;
  initialOrder: string[];
  initialVisible: Record<string, boolean>;
}) {
  const draft = useDraftStore((state) => state.draft);
  const setSections = useDraftStore((state) => state.setSections);
  const [order, setOrder] = useState<SectionKey[]>(() => completeSectionOrder(initialOrder));
  const [visible, setVisible] = useState<Record<string, boolean>>(initialVisible);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const dirty = useRef(false);

  useEffect(() => {
    if (!dirty.current) return;
    setStatus('saving');
    const timer = window.setTimeout(() => {
      void (async () => {
        const result = await saveSectionsAction({
          invitationId,
          sectionOrder: order,
          sectionVisible: visible,
        });
        setStatus(result.status === 'saved' ? 'saved' : 'error');
      })();
    }, 600);
    return () => window.clearTimeout(timer);
  }, [order, visible, invitationId]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const commit = (nextOrder: SectionKey[], nextVisible: Record<string, boolean>): void => {
    dirty.current = true;
    setOrder(nextOrder);
    setVisible(nextVisible);
    setSections({ sectionOrder: nextOrder, sectionVisible: nextVisible });
  };

  const onDragEnd = (event: DragEndEvent): void => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = order.indexOf(active.id as SectionKey);
    const newIndex = order.indexOf(over.id as SectionKey);
    if (oldIndex < 0 || newIndex < 0) return;
    commit(arrayMove(order, oldIndex, newIndex), visible);
  };

  return (
    <div className="space-y-3" data-testid="section-sortable">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">Urutan &amp; visibilitas</h2>
          <p className="text-muted text-xs">
            Seret handle (atau Tab + Space + panah untuk keyboard) untuk mengubah urutan.
          </p>
        </div>
        <p
          data-testid="sections-status"
          data-status={status}
          className="text-muted text-[0.7rem]"
          role="status"
        >
          {status === 'saving'
            ? 'Menyimpan…'
            : status === 'saved'
              ? 'Tersimpan'
              : status === 'error'
                ? 'Gagal menyimpan'
                : ''}
        </p>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis]}
        onDragEnd={onDragEnd}
      >
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <ul className="space-y-1.5">
            {order.map((section) => {
              const locked = isSectionLocked(section, features);
              return (
                <SortableRow
                  key={section}
                  section={section}
                  visible={isVisible(visible, section)}
                  locked={locked}
                  onToggle={() =>
                    commit(order, {
                      ...visible,
                      [section]: !isVisible(visible, section),
                    })
                  }
                />
              );
            })}
          </ul>
        </SortableContext>
      </DndContext>

      {draft ? (
        <p className="text-muted text-[0.65rem]">Pratinjau mengikuti urutan ini tanpa reload.</p>
      ) : null}
    </div>
  );
}
