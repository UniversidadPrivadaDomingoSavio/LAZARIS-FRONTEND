import type { ReactNode } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

export default function OrdenarLista<T extends { id: number }>({
  elementos,
  onCambiar,
  bloqueado,
  children,
}: {
  elementos: T[];
  onCambiar: (elementos: T[]) => void;
  bloqueado: boolean;
  children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (bloqueado || !over || active.id === over.id) return;
        const a = elementos.findIndex((e) => e.id === active.id),
          b = elementos.findIndex((e) => e.id === over.id);
        if (a >= 0 && b >= 0) onCambiar(arrayMove(elementos, a, b));
      }}
    >
      <SortableContext
        items={elementos.map((e) => e.id)}
        strategy={verticalListSortingStrategy}
      >
        {children}
      </SortableContext>
    </DndContext>
  );
}
