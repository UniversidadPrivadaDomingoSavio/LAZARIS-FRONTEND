import {
  ExternalLink,
  FileStack,
  Package,
  ChartColumnIncreasing,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavChild {
  id: string;
  label: string;
}

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
  /** Subopciones de esta entrada. La maqueta solo representa estos datos. */
  children?: NavChild[];
}

export const navigation: NavItem[] = [
  {
    id: "Plantillas",
    label: "Plantillas",
    icon: FileStack,
    children: [
      { id: "Escala", label: "Escala" },
      { id: "Rubrica", label: "Rubrica" },
      { id: "Lista de Cotejo", label: "Lista de Cotejo" },
      { id: "Custionario", label: "Custionario" },
    ],
  },
  {
    id: "Modelos de Evaluación",
    label: "Modelos de Evaluación",
    icon: Package,
    children: [
      { id: "Modelos", label: "Modelos" },
      { id: "Instancias de Evaluación", label: "Instancias de Evaluación" },
    ],
  },
  {
    id: "Reultados",
    label: "Reultados",
    icon: ChartColumnIncreasing,
    badge: "30+",
    children: [
      { id: "line", label: "Line" },
      { id: "bar", label: "Bar" },
      { id: "pie", label: "Pie" },
    ],
  },
  { id: "docs", label: "Documentation", icon: ExternalLink },
];
