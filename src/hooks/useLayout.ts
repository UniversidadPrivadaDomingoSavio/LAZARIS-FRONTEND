import { navigation } from "../data/navigation";
import type { NavChild, NavItem } from "../data/navigation";

//Interfaz de los estados del reducer
export interface SliderbarState {
  activeId: NavItem["id"];
  activeChildrenId: NavChild["id"];
  panelOpen: boolean;
}

//Valor inicial del estado "" vacio representa que no hay nada seleccionado
export const initialSliderBarState: SliderbarState = {
  activeId: "",
  activeChildrenId: "",
  panelOpen: false,
};

//Definimos las acciones del reducer
export type SliderbarActions =
  | {
      type: "Sincronizar-ruta";
      payload: { item: string; child: string; abrir: boolean };
    }
  | { type: "Selected-item"; payload: { item: NavItem["id"] } } //Cambiar de item seleccionado
  | { type: "Selected-itemChild"; payload: { item: NavChild["id"] } }
  | { type: "Close-Second-Slider" }; //cerrar con la X del segundo slider manteniendo el item seleccionado

export const sliderBarReducer = (
  state: SliderbarState = initialSliderBarState,
  action: SliderbarActions,
): SliderbarState => {
  if (action.type === "Sincronizar-ruta") {
    return {
      activeId: action.payload.item,
      activeChildrenId: action.payload.child,
      panelOpen: action.payload.abrir,
    };
  }
  //Acciones
  if (action.type === "Selected-item") {
    const item = navigation.find((item) => item.id === action.payload.item);

    //Este if es en caso de que item sea indefinido
    if (!item) return state;

    let hasChildren = false;

    if (item.children && item.children.length > 0) {
      hasChildren = true;
    }

    //devolvemos el mismo state para que se quede seleccionado el children que haya seleccionado el usuario y navegue por el menu
    return {
      activeId: item.id,
      activeChildrenId: state.activeChildrenId,
      panelOpen: hasChildren,
    };
  }

  if (action.type === "Close-Second-Slider") {
    return {
      activeId: state.activeId,
      activeChildrenId: state.activeChildrenId,
      panelOpen: false,
    };
  }

  if (action.type === "Selected-itemChild") {
    return {
      ...state,
      activeChildrenId: action.payload.item,
    };
  }

  // Si no se aplica ninguna regla, conservamos el estado.
  return state;
};
