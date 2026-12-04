import type { CSSProperties, MouseEvent as ReactMouseEvent } from "react";

export type TypeVirtualTableCellAttrs = {
  className?: string;
  style?: CSSProperties;
  title?: string;
  id?: string;
  role?: string;
  tabIndex?: number;
  colSpan?: number;
  rowSpan?: number;
  onClick?: (event: ReactMouseEvent<HTMLElement>) => void;
  onDoubleClick?: (event: ReactMouseEvent<HTMLElement>) => void;
  onContextMenu?: (event: ReactMouseEvent<HTMLElement>) => void;
  onMouseEnter?: (event: ReactMouseEvent<HTMLElement>) => void;
  onMouseLeave?: (event: ReactMouseEvent<HTMLElement>) => void;
} & Record<`data-${string}`, string | number | boolean | undefined> &
  Record<`aria-${string}`, string | number | boolean | undefined>;

const BLOCKED_ATTRS = new Set([
  "children",
  "dangerouslySetInnerHTML",
  "innerHTML",
  "innerText",
  "href",
  "src",
  "srcDoc",
  "srcdoc",
  "srcSet",
  "srcset",
  "action",
  "formAction",
  "cite",
  "poster",
  "xlinkHref",
  "ref",
  "key",
]);

const ALLOWED_KEYS = new Set([
  "className",
  "style",
  "title",
  "id",
  "role",
  "tabIndex",
  "colSpan",
  "rowSpan",
  "onClick",
  "onDoubleClick",
  "onContextMenu",
  "onMouseEnter",
  "onMouseLeave",
]);

/** 透传 onCell / onHeaderCell 的安全属性，过滤危险字段 */
export const pickSafeCellAttrs = (
  attrs?: TypeVirtualTableCellAttrs | void | null,
): TypeVirtualTableCellAttrs | undefined => {
  if (!attrs) return undefined;
  const next: Record<string, unknown> = {};
  Object.entries(attrs).forEach(([key, value]) => {
    if (value == null) return;
    if (BLOCKED_ATTRS.has(key)) return;
    if (key.startsWith("on") && typeof value !== "function") return;
    const allowed = ALLOWED_KEYS.has(key) || key.startsWith("data-") || key.startsWith("aria-");
    if (!allowed) return;
    next[key] = value;
  });
  return Object.keys(next).length ? (next as TypeVirtualTableCellAttrs) : undefined;
};
