import {
  CalendarDays,
  ChartLine,
  ChartPie,
  ClipboardList,
  Grid3X3,
  Layers3,
  ListChecks,
  SlidersHorizontal,
  Table2,
  ExternalLink,
  FileStack,
  Package,
  ChartColumnIncreasing,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavChild {
  id: string;
  label: string;
  icon: LucideIcon;
  path?: string;
}

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
  children?: NavChild[];
}

export const navigation: NavItem[] = [
  {
    id: "Plantillas",
    label: "Plantillas",
    icon: FileStack,
    children: [
      {
        id: "Escala simple",
        label: "Escala simple",
        icon: SlidersHorizontal,
        path: "/plantillas/escalas-simples",
      },
      {
        id: "Escala compuesta",
        label: "Escala compuesta",
        icon: Table2,
        path: "/plantillas/escalas-compuestas",
      },
      {
        id: "Rubrica",
        label: "Rúbrica",
        icon: Grid3X3,
        path: "/plantillas/rubricas",
      },
      {
        id: "Lista de Cotejo",
        label: "Lista de cotejo",
        icon: ListChecks,
        path: "/plantillas/listas-cotejo",
      },
      {
        id: "Cuestionario",
        label: "Cuestionario",
        icon: ClipboardList,
        path: "/plantillas/cuestionarios",
      },
    ],
  },
  {
    id: "Modelos de Evaluación",
    label: "Modelos de evaluación",
    icon: Package,
    children: [
      { id: "Modelos", label: "Modelos", icon: Layers3, path: "/modelos" },
      {
        id: "Instancias de Evaluación",
        label: "Instancias de evaluación",
        icon: CalendarDays,
      },
    ],
  },
  {
    id: "Resultados",
    label: "Resultados",
    icon: ChartColumnIncreasing,
    badge: "30+",
    children: [
      { id: "line", label: "Líneas", icon: ChartLine },
      { id: "bar", label: "Barras", icon: ChartColumnIncreasing },
      { id: "pie", label: "Circular", icon: ChartPie },
    ],
  },
  { id: "docs", label: "Documentación", icon: ExternalLink },
];
