export type DemoRow = {
  key: string;
  children?: DemoRow[];
  details?: Record<string, string>[];
} & Record<string, string | number | DemoRow[] | Record<string, string>[] | undefined>;

const FLAT_COUNT = 100_000;
const FLAT_COLUMNS = 20;
const TREE_ROOTS = 80;
const NESTED_ORDERS = 40;
const NESTED_MAIN_COLUMNS = 500;
const NESTED_DETAIL_COLUMNS = 1000;
const DETAILS_PER_ORDER = 4;

export const flatColumnCount = FLAT_COLUMNS;
export const nestedMainColumnCount = NESTED_MAIN_COLUMNS;
export const nestedDetailColumnCount = NESTED_DETAIL_COLUMNS;

let flatRowsCache: DemoRow[] | null = null;

export const getFlatRows = (): DemoRow[] => {
  if (flatRowsCache) return flatRowsCache;
  const rows: DemoRow[] = new Array(FLAT_COUNT);
  for (let index = 0; index < FLAT_COUNT; index += 1) {
    const row: DemoRow = { key: `flat-${index}` };
    for (let column = 1; column <= FLAT_COLUMNS; column += 1) {
      row[`c${column}`] = column === 1 ? `订单 ${index + 1}` : `R${index + 1}-C${column}`;
    }
    rows[index] = row;
  }
  flatRowsCache = rows;
  return rows;
};

export const treeRows: DemoRow[] = Array.from({ length: TREE_ROOTS }, (_, rootIndex) => {
  const rootKey = `tree-${rootIndex}`;
  const children: DemoRow[] = Array.from({ length: 4 }, (_, childIndex) => {
    const childKey = `${rootKey}-${childIndex}`;
    const child: DemoRow = {
      key: childKey,
      c1: `成员 ${rootIndex + 1}-${childIndex + 1}`,
    };
    for (let column = 2; column <= 8; column += 1) {
      child[`c${column}`] = `T-${childKey}-C${column}`;
    }
    if (childIndex === 0) {
      child.children = [0, 1].map((grandIndex) => {
        const grandKey = `${childKey}-${grandIndex}`;
        const grand: DemoRow = { key: grandKey, c1: `子项 ${grandKey}` };
        for (let column = 2; column <= 8; column += 1) {
          grand[`c${column}`] = `G-${grandKey}-C${column}`;
        }
        return grand;
      });
    }
    return child;
  });
  const root: DemoRow = { key: rootKey, c1: `部门 ${rootIndex + 1}`, children };
  for (let column = 2; column <= 8; column += 1) {
    root[`c${column}`] = `部门字段 ${column}`;
  }
  return root;
});

export const collectTreeKeys = (rows: DemoRow[]): string[] => {
  const keys: string[] = [];
  const walk = (list: DemoRow[]) => {
    list.forEach((row) => {
      if (!row.children?.length) return;
      keys.push(row.key);
      walk(row.children);
    });
  };
  walk(rows);
  return keys;
};

export const nestedRows: DemoRow[] = Array.from({ length: NESTED_ORDERS }, (_, orderIndex) => {
  const row: DemoRow = { key: `order-${orderIndex}`, c1: `订单 ${orderIndex + 1}` };
  for (let column = 2; column <= NESTED_MAIN_COLUMNS; column += 1) {
    row[`c${column}`] = `主表 ${orderIndex + 1}-${column}`;
  }
  row.details = Array.from({ length: DETAILS_PER_ORDER }, (_, detailIndex) => {
    const detail: Record<string, string> = {};
    for (let column = 1; column <= NESTED_DETAIL_COLUMNS; column += 1) {
      detail[`d${column}`] =
        column === 1
          ? `明细 ${orderIndex + 1}-${detailIndex + 1}`
          : `子 ${detailIndex + 1}-${column}`;
    }
    return detail;
  });
  return row;
});
