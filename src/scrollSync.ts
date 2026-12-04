const DEFAULT_COLUMN_WIDTH_PX = 120;

export const getColumnWidthPx = (width?: number | string): number => {
  if (typeof width === "number" && Number.isFinite(width) && width > 0) return width;
  if (typeof width === "string") {
    const trimmed = width.trim();
    if (trimmed.endsWith("px")) {
      const px = Number.parseFloat(trimmed);
      if (Number.isFinite(px) && px > 0) return px;
    }
  }
  return DEFAULT_COLUMN_WIDTH_PX;
};

export type TypeColumnWidthSpec = {
  id: string;
  width: number;
  /** 为 true 时参与剩余宽度分配。冻结列、套表补列保持原宽 */
  grow: boolean;
};

/**
 * 列宽总和小于表格可视宽度时，把多出来的像素分给可伸展列。
 * 总和已经超出可视宽度时保持原宽，继续横向滚动。
 */
export const distributeColumnWidths = (
  columns: readonly TypeColumnWidthSpec[],
  containerWidth: number,
): Map<string, number> => {
  const widths = new Map<string, number>();
  const total = columns.reduce((sum, column) => sum + column.width, 0);
  const flexible = columns.filter((column) => column.grow);
  const shouldFill = containerWidth > total && columns.length > 0;
  const targets = flexible.length > 0 ? flexible : columns;

  if (!shouldFill) {
    columns.forEach((column) => widths.set(column.id, column.width));
    return widths;
  }

  const extra = containerWidth - total;
  const share = Math.floor(extra / targets.length);
  let remainder = extra - share * targets.length;
  const targetIds = new Set(targets.map((column) => column.id));

  columns.forEach((column) => {
    if (!targetIds.has(column.id)) {
      widths.set(column.id, column.width);
      return;
    }
    const bonus = share + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    widths.set(column.id, column.width + bonus);
  });

  return widths;
};
