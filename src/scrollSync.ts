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
