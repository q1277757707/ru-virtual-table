import type { PaginationProps } from "antd";

export const DEFAULT_PAGE_SIZE = 10;

export type TypeVirtualTablePaginationPosition =
  "topLeft" | "topCenter" | "topRight" | "bottomLeft" | "bottomCenter" | "bottomRight";

/** 对齐 antd Table pagination，额外支持 position */
export type TypeVirtualTablePaginationConfig = Omit<
  PaginationProps,
  "current" | "pageSize" | "total" | "onChange" | "onShowSizeChange"
> & {
  current?: number;
  defaultCurrent?: number;
  pageSize?: number;
  defaultPageSize?: number;
  total?: number;
  onChange?: (page: number, pageSize: number) => void;
  onShowSizeChange?: (current: number, size: number) => void;
  position?: TypeVirtualTablePaginationPosition | TypeVirtualTablePaginationPosition[];
};

export type TypeVirtualTablePagination = TypeVirtualTablePaginationConfig | false;

const DEFAULT_POSITIONS: TypeVirtualTablePaginationPosition[] = ["bottomRight"];

export const isPaginationEnabled = (
  pagination?: TypeVirtualTablePagination,
): pagination is TypeVirtualTablePaginationConfig => pagination != null && pagination !== false;

export const normalizePaginationPositions = (
  position?: TypeVirtualTablePaginationPosition | TypeVirtualTablePaginationPosition[],
): TypeVirtualTablePaginationPosition[] => {
  if (!position) return [...DEFAULT_POSITIONS];
  return Array.isArray(position) ? position : [position];
};

export const getPaginationAlign = (position: TypeVirtualTablePaginationPosition) => {
  if (position.endsWith("Left")) return "left" as const;
  if (position.endsWith("Center")) return "center" as const;
  return "right" as const;
};

export const shouldSlicePageData = (dataLength: number, total: number, pageSize: number) => {
  if (dataLength < total) return dataLength > pageSize;
  return true;
};

export const slicePageData = <T>(
  data: T[],
  current: number,
  pageSize: number,
  total: number,
): T[] => {
  if (!shouldSlicePageData(data.length, total, pageSize)) return data;
  const start = (current - 1) * pageSize;
  return data.slice(start, start + pageSize);
};
