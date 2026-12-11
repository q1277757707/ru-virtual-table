import "@virtuoso.dev/data-table/styles.css";

import { Pagination, Spin } from "antd";
import {
  Cell,
  Column,
  ColumnGroup,
  ColumnGroupHeader,
  ColumnHeader,
  localModel,
  VirtuosoDataTable,
  type DataModelHandle,
} from "@virtuoso.dev/data-table";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Key,
  type MouseEvent,
  type ReactNode,
} from "react";
import { pickSafeCellAttrs, type TypeVirtualTableCellAttrs } from "./cellAttrs";
import { getPaginationAlign, type TypeVirtualTablePagination } from "./pagination";
import { useTablePagination } from "./useTablePagination";
import VirtualTableExpandIcon from "./ExpandIcon";
import VirtualTableEmpty from "./EmptyPlaceholder";
import { distributeColumnWidths, getColumnWidthPx } from "./scrollSync";
import ColumnWidthSeed from "./ColumnWidthSeed";
import {
  collectNestedExpandableKeys,
  DEFAULT_NESTED_DATA_INDEX,
  getNestedCellValue,
  getNestedRecords,
  insertNestedDetailRows,
  isNestedTableRow,
  type TypeNestedTableRow,
  type TypeVirtualTableNestedColumn,
} from "./nestedRows";
import {
  virtualTableStyles,
  useVirtualTableToken,
  type TypeVirtualTableHeaderBorderRadius,
} from "./style";
import VirtualTableRow, { type TypeVirtualTableRowContext } from "./TableRow";
import {
  collectExpandableKeys,
  DEFAULT_CHILDREN_COLUMN_NAME,
  DEFAULT_INDENT_SIZE,
  flattenVisibleRows,
  getRecordKey,
  hasTreeChildren,
  type TypeTreeRowMeta,
  type TypeVirtualTableRowKey,
} from "./tree";

export type { TypeVirtualTableHeaderBorderRadius };
export type { TypeVirtualTableCellAttrs };
export type {
  TypeVirtualTablePagination,
  TypeVirtualTablePaginationConfig,
  TypeVirtualTablePaginationPosition,
} from "./pagination";
export type { TypeVirtualTableNestedColumn } from "./nestedRows";

export type TypeVirtualTableExpandIconRenderProps<T = unknown> = {
  expanded: boolean;
  expandable: boolean;
  record: T;
  onExpand: (record: T, event: MouseEvent<HTMLElement>) => void;
};

export type TypeVirtualTableAlign = "left" | "center" | "right";

export type TypeVirtualTableColumn<T = unknown> = {
  title?: ReactNode;
  dataIndex?: keyof T | string | string[];
  key?: string;
  width?: number | string;
  align?: TypeVirtualTableAlign;
  fixed?: "left" | "right";
  render?: (value: unknown, record: T, index: number) => ReactNode;
  /** 为 true 时不渲染该列，不占宽度；默认 false */
  hidden?: boolean;
  /** 对齐 antd columns.onCell，返回值会安全透传到单元格 */
  onCell?: (record: T, rowIndex: number) => TypeVirtualTableCellAttrs | undefined;
  /** 对齐 antd columns.onHeaderCell，返回值会安全透传到表头单元格 */
  onHeaderCell?: (column: TypeVirtualTableColumn<T>) => TypeVirtualTableCellAttrs | undefined;
  /** 父级分组。有 children 时这一列只做分组表头，数据列写在 children 里 */
  children?: TypeVirtualTableColumn<T>[];
  /** 分组表头的 className，仅 children 存在时生效 */
  headerClassName?: string;
};

export type TypeVirtualTableExpandable<T = unknown> = {
  childrenColumnName?: string;
  defaultExpandAllRows?: boolean;
  defaultExpandedRowKeys?: readonly Key[];
  expandedRowKeys?: readonly Key[];
  onExpand?: (expanded: boolean, record: T) => void;
  onExpandedRowsChange?: (expandedKeys: readonly Key[]) => void;
  indentSize?: number;
  rowExpandable?: (record: T) => boolean;
  /** 对齐 antd expandable.expandIcon，不传时使用默认 +/- 图标 */
  expandIcon?: (props: TypeVirtualTableExpandIconRenderProps<T>) => ReactNode;
  /**
   * 套表明细列，所有展开行共用。列序对齐主表可见列，列宽跟主表。
   * 展开后在父行下插入子表表头和明细行，不另挂一张表。
   */
  nestedColumns?: readonly TypeVirtualTableNestedColumn[];
  /** 父行上明细数组的字段名，默认 details */
  nestedDataIndex?: string;
  /**
   * 子表相对主表向右空出的列数，默认 0。
   * 传 1 时子表从主表第 2 列开始排，前面空出的列合并成一块。
   */
  nestedColumnOffset?: number;
  /** 空出并合并的那几列的背景色，只作用于子表行 */
  nestedColumnOffsetBg?: string;
};

export type TypeVirtualTableProps<T = unknown> = {
  columns: TypeVirtualTableColumn<T>[];
  dataSource?: T[];
  rowKey?: TypeVirtualTableRowKey<T>;
  loading?: boolean;
  /** 默认 false：保留最外层边框，只有行分割线。true 时再加单元格竖向边框 */
  bordered?: boolean;
  /** 隔行变色，默认 false；虚拟列表按行 index 奇偶上色，避免滚动后斑马纹错位 */
  striped?: boolean;
  /** 表头左右圆角，默认 true（使用 antd borderRadius）。false / 0 关闭，或传入数字、CSS 尺寸 */
  headerBorderRadius?: TypeVirtualTableHeaderBorderRadius;
  /** 对齐 antd Table pagination：false 或不传则不分页；传入对象则展示 Pagination */
  pagination?: TypeVirtualTablePagination;
  expandable?: TypeVirtualTableExpandable<T>;
  height?: number | string;
  className?: string;
  style?: CSSProperties;
  emptyText?: ReactNode;
};

type TypeColumnMeta<T> = TypeVirtualTableColumn<T> & {
  columnId: string;
  widthCss: string;
  isLast: boolean;
  isExpandColumn: boolean;
  /** 子表多出来、补在主表后面的列。没有标题，不能参与剩余宽度分配 */
  isNestedPad: boolean;
  visibleIndex: number;
  accessor: (row: unknown) => unknown;
  headerClassName: string;
  headerContainerProps: TypeVirtualTableCellAttrs;
  headerRenderer: () => ReactNode;
  cellClassName: string;
  cellRenderer: (params: { cellValue: unknown; row: unknown }) => ReactNode;
};

type TypeCellRenderState<T> = {
  styles: typeof virtualTableStyles;
  enableTree: boolean;
  enableNested: boolean;
  nestedColumns: readonly TypeVirtualTableNestedColumn[];
  nestedDataIndex: string;
  nestedColumnOffset: number;
  indentSize: number;
  rowKey: TypeVirtualTableRowKey<T>;
  expandable?: TypeVirtualTableExpandable<T>;
  metaByKey: Map<Key, TypeTreeRowMeta>;
  expandedKeySet: Set<Key>;
  handleToggleExpand: (record: T, index: number, event: MouseEvent<HTMLElement>) => void;
};

const DEFAULT_COLUMN_WIDTH = 120;
const SCROLL_EDGE_EPSILON = 1;
const EMPTY_EXPANDED_KEYS: readonly Key[] = [];
const TABLE_HEIGHT_STYLE: CSSProperties = { height: "100%" };
const TABLE_COMPONENTS = { Row: VirtualTableRow };

const ALIGN_STYLE: Record<TypeVirtualTableAlign, "alignLeft" | "alignCenter" | "alignRight"> = {
  left: "alignLeft",
  center: "alignCenter",
  right: "alignRight",
};

const flattenColumns = <T,>(columns: TypeVirtualTableColumn<T>[]): TypeVirtualTableColumn<T>[] =>
  columns.flatMap((column) =>
    column.children?.length ? flattenColumns(column.children) : [column],
  );

const getColumnId = <T,>(column: TypeVirtualTableColumn<T>, index: number): string => {
  if (column.key) return column.key;
  const { dataIndex } = column;
  if (Array.isArray(dataIndex)) return dataIndex.map(String).join(".");
  if (dataIndex != null) return String(dataIndex);
  return `col-${index}`;
};

const toCssSize = (width?: number | string): string => {
  if (width == null) return `${DEFAULT_COLUMN_WIDTH}px`;
  return typeof width === "number" ? `${width}px` : width;
};

const getPathValue = (record: unknown, path: string[]): unknown => {
  let current: unknown = record;
  for (const key of path) {
    if (current == null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
};

const getCellValue = <T,>(record: T, column: TypeVirtualTableColumn<T>): unknown => {
  const { dataIndex } = column;
  if (dataIndex == null) return undefined;
  if (Array.isArray(dataIndex)) return getPathValue(record, dataIndex.map(String));
  if (record == null || typeof record !== "object") return undefined;
  return (record as Record<string, unknown>)[String(dataIndex)];
};

const getRowIndex = (row: unknown): number => {
  if (row != null && typeof row === "object" && "index" in row) {
    const index = (row as { index?: unknown }).index;
    if (typeof index === "number") return index;
  }
  return 0;
};

const getRowRecord = <T,>(row: unknown): T | TypeNestedTableRow => {
  if (row != null && typeof row === "object" && "data" in row) {
    return (row as { data: T | TypeNestedTableRow }).data;
  }
  return row as T | TypeNestedTableRow;
};

const formatCellText = (value: unknown): ReactNode => {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return "";
};

const canExpandRecord = <T,>(
  record: T,
  treeExpandable: boolean | undefined,
  enableTree: boolean,
  enableNested: boolean,
  nestedDataIndex: string,
  rowExpandable?: (record: T) => boolean,
) => {
  if (enableTree) return treeExpandable ?? false;
  if (!enableNested) return false;
  if (!getNestedRecords(record, nestedDataIndex).length) return false;
  return rowExpandable ? rowExpandable(record) : true;
};

const renderBodyCell = <T,>(
  column: TypeColumnMeta<T>,
  cellValue: unknown,
  row: unknown,
  state: TypeCellRenderState<T>,
): ReactNode => {
  const item = getRowRecord<T>(row);
  if (isNestedTableRow(item)) {
    const nestedIndex = column.visibleIndex - state.nestedColumnOffset;
    const nestedColumn = nestedIndex >= 0 ? state.nestedColumns[nestedIndex] : undefined;
    if (!nestedColumn) return null;
    if (item.__ruVtNestedHeader) return nestedColumn.title ?? null;
    const value = getNestedCellValue(item.__ruVtRecord, nestedColumn);
    return nestedColumn.render
      ? nestedColumn.render(value, item.__ruVtRecord as never, item.__ruVtIndex)
      : formatCellText(value);
  }

  const record = item;
  const index = getRowIndex(row);
  const content = column.render
    ? column.render(cellValue, record, index)
    : formatCellText(cellValue);

  let body: ReactNode = content;
  if (column.isExpandColumn) {
    const key = getRecordKey(record, index, state.rowKey);
    const treeMeta = state.metaByKey.get(key);
    const level = treeMeta?.level ?? 0;
    const rowExpandable = canExpandRecord(
      record,
      treeMeta?.expandable,
      state.enableTree,
      state.enableNested,
      state.nestedDataIndex,
      state.expandable?.rowExpandable,
    );
    const expanded = state.expandedKeySet.has(key);
    const icon = state.expandable?.expandIcon ? (
      state.expandable.expandIcon({
        expanded,
        expandable: rowExpandable,
        record,
        onExpand: (nextRecord, event) => {
          event.stopPropagation();
          state.handleToggleExpand(nextRecord, index, event);
        },
      })
    ) : (
      <VirtualTableExpandIcon
        expandable={rowExpandable}
        expanded={expanded}
        onToggle={(event) => state.handleToggleExpand(record, index, event)}
      />
    );

    body = (
      <div className={state.styles.cell.treeWrap}>
        {state.enableTree && (
          <span
            aria-hidden
            className={state.styles.cell.indent}
            style={{ width: level * state.indentSize }}
          />
        )}
        {icon}
        <span className={state.styles.cell.treeContent}>{content}</span>
      </div>
    );
  }

  const cellAttrs = pickSafeCellAttrs(column.onCell?.(record, index));
  if (!cellAttrs) return body;
  const { className: cellAttrClassName, style: cellAttrStyle, ...cellAttrRest } = cellAttrs;
  return (
    <div
      className={state.styles.cx(state.styles.cell.attrs, cellAttrClassName)}
      style={cellAttrStyle}
      {...cellAttrRest}
    >
      {body}
    </div>
  );
};

const VirtualTable = <T,>({
  columns,
  dataSource,
  rowKey = "key" as keyof T,
  loading = false,
  bordered = false,
  striped = false,
  headerBorderRadius = true,
  pagination = false,
  expandable,
  height = "100%",
  className,
  style,
  emptyText,
}: TypeVirtualTableProps<T>) => {
  const styles = virtualTableStyles;
  const rootRef = useRef<HTMLDivElement>(null);
  const [pingLeft, setPingLeft] = useState(false);
  const [pingRight, setPingRight] = useState(false);
  const [tableWidth, setTableWidth] = useState(0);

  const childrenColumnName = expandable?.childrenColumnName ?? DEFAULT_CHILDREN_COLUMN_NAME;
  const indentSize = expandable?.indentSize ?? DEFAULT_INDENT_SIZE;
  const enableTree = useMemo(
    () => hasTreeChildren(dataSource, childrenColumnName),
    [dataSource, childrenColumnName],
  );
  const enableNested = !!expandable?.nestedColumns?.length;
  const nestedDataIndex = expandable?.nestedDataIndex ?? DEFAULT_NESTED_DATA_INDEX;
  const nestedColumnOffset = Math.max(0, Math.floor(expandable?.nestedColumnOffset ?? 0));
  const nestedColumnOffsetBg = expandable?.nestedColumnOffsetBg;
  const nestedColumns = useMemo(
    () => (expandable?.nestedColumns ?? []).filter((column) => !column.hidden),
    [expandable?.nestedColumns],
  );
  const enableExpandColumn = enableTree || enableNested;

  const [innerExpandedKeys, setInnerExpandedKeys] = useState<Key[]>(() => {
    if (expandable?.expandedRowKeys) return [...expandable.expandedRowKeys];
    if (expandable?.defaultExpandedRowKeys) return [...expandable.defaultExpandedRowKeys];
    if (expandable?.defaultExpandAllRows) {
      if (hasTreeChildren(dataSource, childrenColumnName)) {
        return collectExpandableKeys(
          dataSource ?? [],
          childrenColumnName,
          rowKey,
          expandable.rowExpandable,
        );
      }
      if (expandable.nestedColumns?.length) {
        return collectNestedExpandableKeys(
          dataSource ?? [],
          expandable.nestedDataIndex ?? DEFAULT_NESTED_DATA_INDEX,
          rowKey,
          expandable.rowExpandable,
        );
      }
    }
    return [];
  });

  const isExpandedControlled = expandable?.expandedRowKeys != null;
  const expandedKeys = isExpandedControlled
    ? (expandable.expandedRowKeys ?? EMPTY_EXPANDED_KEYS)
    : innerExpandedKeys;
  const expandedKeySet = useMemo(() => new Set(expandedKeys), [expandedKeys]);
  const tokenVars = useVirtualTableToken(height, style, headerBorderRadius);

  const {
    hidden: paginationHidden,
    config: paginationConfig,
    pagedData,
    current: paginationCurrent,
    pageSize: paginationPageSize,
    total: paginationTotal,
    positions: paginationPositions,
    handleChange: handlePaginationChange,
    handleShowSizeChange,
  } = useTablePagination(pagination, dataSource);

  const paginationPageToken = `${paginationCurrent}-${paginationPageSize}`;
  const prevPaginationPageToken = useRef(paginationPageToken);

  const { visibleRows, metaByKey } = useMemo(() => {
    const source = pagedData;
    if (!enableTree) {
      const rows = enableNested
        ? insertNestedDetailRows(
            source,
            expandedKeySet,
            rowKey,
            nestedDataIndex,
            expandable?.rowExpandable,
          )
        : source;
      return { visibleRows: rows, metaByKey: new Map() };
    }
    const flattened = flattenVisibleRows(
      source,
      childrenColumnName,
      expandedKeySet,
      rowKey,
      expandable?.rowExpandable,
    );
    return { visibleRows: flattened.rows, metaByKey: flattened.metaByKey };
  }, [
    childrenColumnName,
    enableNested,
    enableTree,
    expandedKeySet,
    expandable?.rowExpandable,
    nestedDataIndex,
    pagedData,
    rowKey,
  ]);

  const [model] = useState<DataModelHandle<T | TypeNestedTableRow>>(() =>
    localModel<T | TypeNestedTableRow>({ data: visibleRows }),
  );

  useEffect(() => {
    model.setData?.(visibleRows);
  }, [model, visibleRows]);

  useEffect(() => {
    return () => {
      model.destroy();
    };
  }, [model]);

  useEffect(() => {
    const pageToken = `${paginationCurrent}-${paginationPageSize}`;
    if (prevPaginationPageToken.current === pageToken) return;
    prevPaginationPageToken.current = pageToken;
    const scroller = rootRef.current?.querySelector<HTMLElement>(
      '[data-testid="virtuoso-table-scroller"]',
    );
    if (scroller) scroller.scrollTop = 0;
  }, [paginationCurrent, paginationPageSize]);

  const renderPagination = (side: "top" | "bottom") => {
    if (paginationHidden || !paginationConfig) return null;
    const items = paginationPositions.filter((position) =>
      side === "top" ? position.startsWith("top") : position.startsWith("bottom"),
    );
    if (!items.length) return null;
    const {
      className: paginationClassName,
      style: paginationStyle,
      position: _paginationPosition,
      current: _paginationCurrentProp,
      defaultCurrent: _defaultCurrent,
      pageSize: _paginationPageSizeProp,
      defaultPageSize: _defaultPageSize,
      total: _paginationTotalProp,
      onChange: _onChange,
      onShowSizeChange: _onShowSizeChange,
      ...paginationRest
    } = paginationConfig;
    return (
      <div
        className={styles.cx(
          styles.pagination.bar,
          side === "top" ? styles.pagination.top : styles.pagination.bottom,
        )}
      >
        {items.map((position) => (
          <div
            key={position}
            className={styles.cx(
              styles.pagination.slot,
              styles.pagination[getPaginationAlign(position)],
            )}
          >
            <Pagination
              {...paginationRest}
              current={paginationCurrent}
              pageSize={paginationPageSize}
              total={paginationTotal}
              className={paginationClassName}
              style={paginationStyle}
              onChange={handlePaginationChange}
              onShowSizeChange={handleShowSizeChange}
            />
          </div>
        ))}
      </div>
    );
  };

  const handleToggleExpand = useCallback(
    (record: T, index: number, event: MouseEvent<HTMLElement>) => {
      event.stopPropagation();
      const key = getRecordKey(record, index, rowKey);
      const nextExpanded = !expandedKeySet.has(key);
      const nextKeys = nextExpanded
        ? [...expandedKeys, key]
        : expandedKeys.filter((item) => item !== key);
      if (!isExpandedControlled) setInnerExpandedKeys(nextKeys);
      expandable?.onExpand?.(nextExpanded, record);
      expandable?.onExpandedRowsChange?.(nextKeys);
    },
    [expandable, expandedKeySet, expandedKeys, isExpandedControlled, rowKey],
  );

  const cellRenderStateRef = useRef<TypeCellRenderState<T>>({
    styles,
    enableTree,
    enableNested,
    nestedColumns,
    nestedDataIndex,
    nestedColumnOffset,
    indentSize,
    rowKey,
    expandable,
    metaByKey,
    expandedKeySet,
    handleToggleExpand,
  });
  cellRenderStateRef.current = {
    styles,
    enableTree,
    enableNested,
    nestedColumns,
    nestedDataIndex,
    nestedColumnOffset,
    indentSize,
    rowKey,
    expandable,
    metaByKey,
    expandedKeySet,
    handleToggleExpand,
  };

  const columnMetas = useMemo<TypeColumnMeta<T>[]>(() => {
    const flatColumns = flattenColumns(columns);
    const sourceColumns = flatColumns
      .map((column, index) => ({ column, index }))
      .filter(({ column }) => !column.hidden);
    const padCount = enableNested
      ? Math.max(0, nestedColumns.length + nestedColumnOffset - sourceColumns.length)
      : 0;
    const visibleColumns = sourceColumns.slice();
    for (let padIndex = 0; padIndex < padCount; padIndex += 1) {
      const visibleIndex = sourceColumns.length + padIndex;
      const nestedColumn = nestedColumns[visibleIndex - nestedColumnOffset];
      visibleColumns.push({
        column: {
          key: `ru-vt-nested-pad-${visibleIndex}`,
          width: nestedColumn?.width ?? DEFAULT_COLUMN_WIDTH,
        },
        index: flatColumns.length + padIndex,
      });
    }
    return visibleColumns.map(({ column, index }, visibleIndex) => {
      const isLast = visibleIndex === visibleColumns.length - 1;
      const isExpandColumn = enableExpandColumn && visibleIndex === 0;
      const headerAttrs = pickSafeCellAttrs(column.onHeaderCell?.(column));
      const {
        className: headerAttrClassName,
        style: headerAttrStyle,
        ...headerAttrRest
      } = headerAttrs ?? {};
      const widthCss = toCssSize(column.width);
      const meta: TypeColumnMeta<T> = {
        ...column,
        columnId: getColumnId(column, index),
        widthCss,
        isLast,
        isExpandColumn,
        isNestedPad: column.key?.startsWith("ru-vt-nested-pad-") === true,
        visibleIndex,
        accessor: (row: unknown) =>
          isNestedTableRow(row) ? undefined : getCellValue(row as T, column),
        headerClassName: styles.cx(
          styles.header.measure,
          styles.header[ALIGN_STYLE[column.align ?? "left"]],
          !bordered && !isLast && styles.header.split,
        ),
        headerContainerProps: {
          ...headerAttrRest,
          className: headerAttrClassName,
          style: {
            ["--ru-vt-col-width" as string]: widthCss,
            ...headerAttrStyle,
          },
        },
        headerRenderer: () => column.title ?? "\u00a0",
        cellClassName: styles.cx(
          styles.cell.body,
          !isExpandColumn && styles.cell.ellipsis,
          styles.cell[ALIGN_STYLE[column.align ?? "left"]],
          visibleIndex < nestedColumnOffset && "ru-vt__col-nested-offset",
          visibleIndex === nestedColumnOffset - 1 && "ru-vt__col-nested-offset-end",
          !bordered && !isLast && "ru-vt__col-split",
        ),
        cellRenderer: ({ cellValue, row }) =>
          renderBodyCell(meta, cellValue, row, cellRenderStateRef.current),
      };
      return meta;
    });
  }, [
    bordered,
    columns,
    enableExpandColumn,
    enableNested,
    nestedColumns,
    styles.cell.alignCenter,
    styles.cell.alignLeft,
    styles.cell.alignRight,
    styles.cell.body,
    styles.cell.ellipsis,
    styles.cx,
    styles.header.alignCenter,
    styles.header.alignLeft,
    styles.header.alignRight,
    styles.header.measure,
    styles.header.split,
    nestedColumnOffset,
  ]);

  const columnWidths = useMemo(
    () =>
      distributeColumnWidths(
        columnMetas.map((column) => ({
          id: column.columnId,
          width: getColumnWidthPx(column.width),
          grow: !column.fixed && !column.isNestedPad,
        })),
        tableWidth,
      ),
    [columnMetas, tableWidth],
  );

  const columnNodes = useMemo(() => {
    const metaById = new Map(columnMetas.map((column) => [column.columnId, column]));
    let flatIndex = 0;

    const renderDataColumn = (column: TypeVirtualTableColumn<T>) => {
      const columnId = getColumnId(column, flatIndex);
      flatIndex += 1;
      const meta = metaById.get(columnId);
      if (!meta) return null;
      const widthPx = columnWidths.get(meta.columnId) ?? getColumnWidthPx(meta.width);
      return (
        <Column
          key={meta.columnId}
          id={meta.columnId}
          accessor={meta.accessor}
          sticky={meta.fixed}
          grow={meta.fixed || meta.isNestedPad ? 0 : 1}
        >
          <ColumnHeader
            className={meta.headerClassName}
            containerProps={{
              ...meta.headerContainerProps,
              style: {
                ...meta.headerContainerProps.style,
                ["--ru-vt-col-width" as string]: `${widthPx}px`,
              },
            }}
          >
            {meta.headerRenderer}
          </ColumnHeader>
          <Cell className={meta.cellClassName}>{meta.cellRenderer}</Cell>
        </Column>
      );
    };

    const renderColumn = (column: TypeVirtualTableColumn<T>, index: number): ReactNode => {
      if (column.children?.length) {
        const groupId = column.key ?? `group-${index}`;
        const leaves = flattenColumns(column.children);
        const fixedSides = leaves.map((leaf) => leaf.fixed);
        const groupSticky =
          fixedSides.length > 0 && fixedSides.every((side) => side && side === fixedSides[0])
            ? fixedSides[0]
            : undefined;
        return (
          <ColumnGroup key={groupId} sticky={groupSticky}>
            <ColumnGroupHeader className={column.headerClassName}>
              {() => column.title ?? "\u00a0"}
            </ColumnGroupHeader>
            {column.children.map((child, childIndex) => renderColumn(child, childIndex))}
          </ColumnGroup>
        );
      }
      return renderDataColumn(column);
    };

    const nodes = columns.map((column, index) => renderColumn(column, index));
    const pads = columnMetas
      .filter((column) => column.isNestedPad)
      .map((meta) => {
        const widthPx = columnWidths.get(meta.columnId) ?? getColumnWidthPx(meta.width);
        return (
          <Column
            key={meta.columnId}
            id={meta.columnId}
            accessor={meta.accessor}
            sticky={meta.fixed}
            grow={0}
          >
            <ColumnHeader
              className={meta.headerClassName}
              containerProps={{
                ...meta.headerContainerProps,
                style: {
                  ...meta.headerContainerProps.style,
                  ["--ru-vt-col-width" as string]: `${widthPx}px`,
                },
              }}
            >
              {meta.headerRenderer}
            </ColumnHeader>
            <Cell className={meta.cellClassName}>{meta.cellRenderer}</Cell>
          </Column>
        );
      });
    return [...nodes, ...pads];
  }, [columnMetas, columnWidths, columns]);

  const hasFixLeft = columnMetas.some((column) => column.fixed === "left");
  const hasFixRight = columnMetas.some((column) => column.fixed === "right");

  const computeRowKey = useCallback(
    ({ data, index }: { data: unknown; index: number }) => {
      if (isNestedTableRow(data)) {
        return data.__ruVtNestedHeader
          ? `ru-vt-nested-h:${data.__ruVtParentKey}`
          : `ru-vt-nested:${data.__ruVtParentKey}:${data.__ruVtIndex}`;
      }
      return getRecordKey(data as T, index, rowKey);
    },
    [rowKey],
  );

  const getItem = useCallback((index: number) => visibleRows[index], [visibleRows]);

  const tableContext = useMemo<TypeVirtualTableRowContext<T>>(
    () => ({
      emptyText,
      getItem,
    }),
    [emptyText, getItem],
  );

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const getScroller = () =>
      root.querySelector<HTMLElement>(':scope [data-testid="virtuoso-table-scroller"]');

    let scroller: HTMLElement | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let mutationObserver: MutationObserver | null = null;

    const updatePing = () => {
      const next = getScroller();
      if (next !== scroller) {
        if (scroller && resizeObserver) resizeObserver.unobserve(scroller);
        scroller = next;
        if (scroller && resizeObserver) resizeObserver.observe(scroller);
        if (scroller) mutationObserver?.disconnect();
      }
      const widthTarget =
        scroller ?? root.querySelector<HTMLElement>(".ru-vt-shell__body");
      const nextWidth = widthTarget?.clientWidth ?? 0;
      setTableWidth((prev) => (prev === nextWidth ? prev : nextWidth));
      if (!scroller) {
        setPingLeft((prev) => (prev ? false : prev));
        setPingRight((prev) => (prev ? false : prev));
        return;
      }
      const { scrollLeft, scrollWidth } = scroller;
      // 用户拖的是覆盖在表格上的滚动条。它的可滚距离比内容区短，内容区的 scrollLeft 到不了自己的尽头
      const horizontalOverlay = [
        ...(scroller.parentElement?.querySelectorAll<HTMLElement>(
          ':scope > [data-testid="virtuoso-scrollbar-overlay"]',
        ) ?? []),
      ].find((overlay) => overlay.scrollWidth - overlay.clientWidth > SCROLL_EDGE_EPSILON);
      const edgeScrollLeft = horizontalOverlay ? horizontalOverlay.scrollLeft : scrollLeft;
      const edgeMaxScroll = horizontalOverlay
        ? Math.max(0, horizontalOverlay.scrollWidth - horizontalOverlay.clientWidth)
        : Math.max(0, scrollWidth - scroller.clientWidth);
      const nextLeft = edgeScrollLeft > SCROLL_EDGE_EPSILON;
      const nextRight = edgeMaxScroll - edgeScrollLeft > SCROLL_EDGE_EPSILON;
      setPingLeft((prev) => (prev === nextLeft ? prev : nextLeft));
      setPingRight((prev) => (prev === nextRight ? prev : nextRight));
    };

    resizeObserver = new ResizeObserver(updatePing);
    mutationObserver = new MutationObserver(updatePing);

    const onScroll = (event: Event) => {
      const target = event.target;
      if (
        target !== scroller &&
        !(target instanceof HTMLElement && target.dataset.testid === "virtuoso-scrollbar-overlay")
      ) {
        return;
      }
      updatePing();
    };

    updatePing();
    if (!scroller) mutationObserver.observe(root, { childList: true, subtree: true });

    root.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", updatePing);

    return () => {
      root.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", updatePing);
      mutationObserver?.disconnect();
      resizeObserver?.disconnect();
    };
  }, [columns, dataSource, loading]);

  return (
    <div
      ref={rootRef}
      className={styles.cx(
        "ru-vt",
        styles.shell.root,
        styles.stickyShadow.root,
        styles.stripe.root,
        striped && "ru-vt--striped",
        pingLeft && "ru-vt--ping-left",
        pingRight && "ru-vt--ping-right",
        hasFixLeft && "ru-vt--fix-left",
        hasFixRight && "ru-vt--fix-right",
        className,
      )}
      style={
        nestedColumnOffsetBg
          ? { ...tokenVars, ["--ru-vt-nested-offset-bg" as string]: nestedColumnOffsetBg }
          : tokenVars
      }
    >
      {renderPagination("top")}
      <Spin spinning={loading} wrapperClassName={styles.shell.spin}>
        <div className={styles.cx(styles.shell.body, "ru-vt__viewport")}>
          <VirtuosoDataTable<T | TypeNestedTableRow, TypeVirtualTableRowContext<T>>
            model={model}
            context={tableContext}
            computeRowKey={computeRowKey}
            EmptyPlaceholder={VirtualTableEmpty}
            columnOverscanCount={3}
            increaseViewportBy={200}
            components={TABLE_COMPONENTS}
            className={styles.cx(
              styles.shell.table,
              styles.header.table,
              styles.cell.table,
              styles.expandedRow.table,
              !bordered && styles.border.frame,
              bordered && styles.border.table,
            )}
            style={TABLE_HEIGHT_STYLE}
          >
            {columnNodes}
            <ColumnWidthSeed widths={columnWidths} />
          </VirtuosoDataTable>
        </div>
      </Spin>
      {renderPagination("bottom")}
    </div>
  );
};

export default VirtualTable;
