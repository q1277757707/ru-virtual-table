import { useCallback, useMemo, useState } from "react";
import {
  DEFAULT_PAGE_SIZE,
  isPaginationEnabled,
  normalizePaginationPositions,
  slicePageData,
  type TypeVirtualTablePagination,
  type TypeVirtualTablePaginationConfig,
} from "./pagination";

export const useTablePagination = <T>(
  pagination: TypeVirtualTablePagination | undefined,
  dataSource: T[] | undefined,
) => {
  const enabled = isPaginationEnabled(pagination);
  const config: TypeVirtualTablePaginationConfig | undefined = enabled ? pagination : undefined;
  const source = dataSource ?? [];

  const [innerCurrent, setInnerCurrent] = useState(() => config?.defaultCurrent ?? 1);
  const [innerPageSize, setInnerPageSize] = useState(
    () => config?.defaultPageSize ?? DEFAULT_PAGE_SIZE,
  );

  const isCurrentControlled = config?.current != null;
  const isPageSizeControlled = config?.pageSize != null;
  const pageSize = Math.max(
    1,
    isPageSizeControlled ? (config.pageSize ?? DEFAULT_PAGE_SIZE) : innerPageSize,
  );
  const total = config?.total ?? source.length;
  const maxPage = Math.max(1, Math.ceil((total || 0) / pageSize) || 1);
  const rawCurrent = isCurrentControlled ? (config.current ?? 1) : innerCurrent;
  const current = Math.min(Math.max(rawCurrent, 1), maxPage);

  const pagedData = useMemo(() => {
    const list = dataSource ?? [];
    return enabled ? slicePageData(list, current, pageSize, total) : list;
  }, [current, dataSource, enabled, pageSize, total]);

  const handleChange = useCallback(
    (page: number, nextSize: number) => {
      const size = Math.max(1, nextSize || pageSize);
      const nextMax = Math.max(1, Math.ceil((total || 0) / size) || 1);
      const nextPage = Math.min(Math.max(page, 1), nextMax);
      if (!isCurrentControlled) setInnerCurrent(nextPage);
      if (!isPageSizeControlled) setInnerPageSize(size);
      config?.onChange?.(nextPage, size);
    },
    [config, isCurrentControlled, isPageSizeControlled, pageSize, total],
  );

  const handleShowSizeChange = useCallback(
    (page: number, size: number) => {
      config?.onShowSizeChange?.(page, size);
    },
    [config],
  );

  const positions = normalizePaginationPositions(config?.position);
  const hidden = !enabled || (!!config?.hideOnSinglePage && total <= pageSize);

  return {
    enabled,
    hidden,
    config,
    pagedData,
    current,
    pageSize,
    total,
    positions,
    handleChange,
    handleShowSizeChange,
  };
};
