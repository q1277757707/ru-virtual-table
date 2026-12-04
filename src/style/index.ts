import stylesheet from "./virtual-table.scss";

export { useVirtualTableToken } from "./useTableToken";
export type { TypeVirtualTableHeaderBorderRadius } from "./useTableToken";
export { virtualTableStyles } from "./classes";

const STYLE_MARKER = "data-ru-vt";

if (typeof document !== "undefined") {
  let style = document.head.querySelector<HTMLStyleElement>(`style[${STYLE_MARKER}]`);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute(STYLE_MARKER, "");
    document.head.appendChild(style);
  }
  if (style.textContent !== stylesheet) style.textContent = stylesheet;
}
