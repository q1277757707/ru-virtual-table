import type { Key, ReactNode } from "react";
import { getRecordKey, type TypeVirtualTableRowKey } from "./tree";

/** 套表列。所有展开行共用这一份，列序对齐主表可见列，列宽用主表的。 */
export type TypeVirtualTableNestedColumn = {
  title?: ReactNode;
  dataIndex?: string | number | readonly (string | number)[];
  key?: string;
  width?: number | string;
  hidden?: boolean;
  align?: "left" | "center" | "right";
  render?: (value: unknown, record: never, index: number) => ReactNode;
};

export const DEFAULT_NESTED_DATA_INDEX = "details";

export type TypeNestedTableRow = {
  __ruVtNestedRow: true;
  __ruVtNestedHeader: boolean;
  __ruVtParentKey: Key;
  __ruVtRecord?: unknown;
  __ruVtIndex: number;
  /** 同一组子表的最后一行，合并块的下边框留在这一行 */
  __ruVtNestedLast?: boolean;
};

export const isNestedTableRow = (row: unknown): row is TypeNestedTableRow =>
  !!row && typeof row === "object" && (row as TypeNestedTableRow).__ruVtNestedRow === true;

export const getNestedRecords = (record: unknown, dataIndex: string): unknown[] => {
  if (record == null || typeof record !== "object") return [];
  const value = (record as Record<string, unknown>)[dataIndex];
  return Array.isArray(value) ? value : [];
};

export const collectNestedExpandableKeys = <T>(
  data: T[],
  dataIndex: string,
  rowKey: TypeVirtualTableRowKey<T>,
  rowExpandable?: (record: T) => boolean,
): Key[] =>
  data
    .filter((record) => {
      if (!getNestedRecords(record, dataIndex).length) return false;
      return rowExpandable ? rowExpandable(record) : true;
    })
    .map((record, index) => getRecordKey(record, index, rowKey));

const getPathValue = (record: unknown, path: readonly (string | number)[]): unknown => {
  let current: unknown = record;
  for (const key of path) {
    if (current == null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[String(key)];
  }
  return current;
};

export const getNestedCellValue = (
  record: unknown,
  column: TypeVirtualTableNestedColumn,
): unknown => {
  const { dataIndex } = column;
  if (dataIndex == null || record == null || typeof record !== "object") return undefined;
  if (Array.isArray(dataIndex)) return getPathValue(record, dataIndex);
  return (record as Record<string, unknown>)[String(dataIndex)];
};

/** 展开后在父行下面插入子表表头和明细行，仍走主表这一条虚拟列表。 */
export const insertNestedDetailRows = <T>(
  rows: T[],
  expandedKeySet: Set<Key>,
  rowKey: TypeVirtualTableRowKey<T>,
  dataIndex: string,
  rowExpandable?: (record: T) => boolean,
): Array<T | TypeNestedTableRow> => {
  const result: Array<T | TypeNestedTableRow> = [];
  rows.forEach((record, index) => {
    result.push(record);
    const details = getNestedRecords(record, dataIndex);
    const canExpand = details.length > 0 && (rowExpandable ? rowExpandable(record) : true);
    if (!canExpand) return;
    const key = getRecordKey(record, index, rowKey);
    if (!expandedKeySet.has(key)) return;
    result.push({
      __ruVtNestedRow: true,
      __ruVtNestedHeader: true,
      __ruVtParentKey: key,
      __ruVtIndex: -1,
    });
    details.forEach((detail, detailIndex) => {
      result.push({
        __ruVtNestedRow: true,
        __ruVtNestedHeader: false,
        __ruVtParentKey: key,
        __ruVtRecord: detail,
        __ruVtIndex: detailIndex,
        __ruVtNestedLast: detailIndex === details.length - 1,
      });
    });
  });
  return result;
};
