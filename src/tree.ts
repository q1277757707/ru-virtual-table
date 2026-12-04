import type { Key } from "react";

export type TypeVirtualTableRowKey<T> = keyof T | string | ((record: T, index: number) => Key);

export type TypeTreeRowMeta = {
  level: number;
  expandable: boolean;
};

export const DEFAULT_CHILDREN_COLUMN_NAME = "children";
export const DEFAULT_INDENT_SIZE = 15;

export const getTreeChildren = <T>(record: T, childrenColumnName: string): T[] | undefined => {
  if (record == null || typeof record !== "object") return undefined;
  const value = (record as Record<string, unknown>)[childrenColumnName];
  return Array.isArray(value) ? (value as T[]) : undefined;
};

export const getRecordKey = <T>(
  record: T,
  index: number,
  rowKey: TypeVirtualTableRowKey<T>,
): Key => {
  if (typeof rowKey === "function") return rowKey(record, index);
  if (record != null && typeof record === "object") {
    const value = (record as Record<string, unknown>)[String(rowKey)];
    if (typeof value === "string" || typeof value === "number") return value;
  }
  return index;
};

export const hasTreeChildren = <T>(data: T[] | undefined, childrenColumnName: string): boolean => {
  if (!data?.length) return false;
  return data.some((row) => Array.isArray(getTreeChildren(row, childrenColumnName)));
};

const isRowExpandable = <T>(
  record: T,
  childrenColumnName: string,
  rowExpandable?: (record: T) => boolean,
): boolean => {
  const children = getTreeChildren(record, childrenColumnName);
  const hasChildren = !!children && children.length > 0;
  if (!hasChildren) return false;
  return rowExpandable ? rowExpandable(record) : true;
};

export const collectExpandableKeys = <T>(
  data: T[],
  childrenColumnName: string,
  rowKey: TypeVirtualTableRowKey<T>,
  rowExpandable?: (record: T) => boolean,
): Key[] => {
  const keys: Key[] = [];
  const walk = (list: T[]) => {
    list.forEach((record, index) => {
      if (isRowExpandable(record, childrenColumnName, rowExpandable)) {
        keys.push(getRecordKey(record, index, rowKey));
      }
      const children = getTreeChildren(record, childrenColumnName);
      if (children?.length) walk(children);
    });
  };
  walk(data);
  return keys;
};

export const flattenVisibleRows = <T>(
  data: T[],
  childrenColumnName: string,
  expandedKeySet: Set<Key>,
  rowKey: TypeVirtualTableRowKey<T>,
  rowExpandable?: (record: T) => boolean,
): { rows: T[]; metaByKey: Map<Key, TypeTreeRowMeta> } => {
  const rows: T[] = [];
  const metaByKey = new Map<Key, TypeTreeRowMeta>();

  const walk = (list: T[], level: number) => {
    list.forEach((record, index) => {
      const key = getRecordKey(record, index, rowKey);
      const expandable = isRowExpandable(record, childrenColumnName, rowExpandable);
      metaByKey.set(key, { level, expandable });
      rows.push(record);
      if (!expandable || !expandedKeySet.has(key)) return;
      const children = getTreeChildren(record, childrenColumnName);
      if (children?.length) walk(children, level + 1);
    });
  };

  walk(data, 0);
  return { rows, metaByKey };
};
