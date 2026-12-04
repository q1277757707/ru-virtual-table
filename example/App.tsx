import { Alert, Button, Space, Switch } from "antd";
import { useMemo, useState } from "react";
import VirtualTable, {
  type TypeVirtualTableColumn,
  type TypeVirtualTableNestedColumn,
} from "../src/index";
import {
  collectTreeKeys,
  flatColumnCount,
  getFlatRows,
  nestedDetailColumnCount,
  nestedMainColumnCount,
  nestedRows,
  treeRows,
  type DemoRow,
} from "./data";

type DemoMode = "flat" | "tree" | "nested";

const MODE_HINT: Record<DemoMode, string> = {
  flat: "平铺 10 万行：用来看纵向虚拟滚动。列数较少，方便同时看横向滚动和冻结列。",
  tree: "树形数据：父级带 children。用全部展开 / 全部收起检查缩进和展开图标。",
  nested:
    "展开套表：40 条订单、主表 500 列、子表 1000 列。子表从第 2 列开始排，前面空出的列合并成一块。子表比主表多出的列，表格会自动补到主表后面。主表行这些列是空的。横向滚动只有主表一条。",
};

const makeColumns = (
  count: number,
  hideFirst: boolean,
  pinEnds: boolean,
): TypeVirtualTableColumn<DemoRow>[] =>
  Array.from({ length: count }, (_, index) => ({
    title: `列 ${index + 1}`,
    dataIndex: `c${index + 1}`,
    key: `c${index + 1}`,
    width: 140,
    fixed: pinEnds && index === 0 ? "left" : pinEnds && index === count - 1 ? "right" : undefined,
    hidden: hideFirst && index === 0,
  }));

const nestedColumns: TypeVirtualTableNestedColumn[] = Array.from(
  { length: nestedDetailColumnCount },
  (_, index) => ({
    title: `子列 ${index + 1}`,
    dataIndex: `d${index + 1}`,
    key: `d${index + 1}`,
    width: 140,
  }),
);

const App = () => {
  const [mode, setMode] = useState<DemoMode>("nested");
  const [expandedKeys, setExpandedKeys] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [pagination, setPagination] = useState(false);
  const [bordered, setBordered] = useState(false);
  const [headerRadius, setHeaderRadius] = useState(true);
  const [hideCol1, setHideCol1] = useState(false);

  const columns = useMemo(() => {
    if (mode === "flat") return makeColumns(flatColumnCount, hideCol1, true);
    if (mode === "tree") return makeColumns(8, hideCol1, true);
    return makeColumns(nestedMainColumnCount, hideCol1, true);
  }, [hideCol1, mode]);

  const dataSource = empty ? [] : mode === "flat" ? getFlatRows() : mode === "tree" ? treeRows : nestedRows;

  const expandable = useMemo(() => {
    if (mode === "flat") return undefined;
    const onExpandedRowsChange = (keys: readonly (string | number)[]) =>
      setExpandedKeys(keys.map(String));
    if (mode === "tree") {
      return { expandedRowKeys: expandedKeys, onExpandedRowsChange };
    }
    return {
      expandedRowKeys: expandedKeys,
      onExpandedRowsChange,
      nestedColumns,
      nestedColumnOffset: 1,
      nestedColumnOffsetBg: "#f7f8fa",
    };
  }, [expandedKeys, mode]);

  const switchMode = (next: DemoMode) => {
    setMode(next);
    setExpandedKeys([]);
  };

  return (
    <div className="demo">
      <h1>虚拟表格示例</h1>
      <Alert type="info" showIcon={false} message={MODE_HINT[mode]} />
      <div className="demo-toolbar">
        <Space wrap size={8}>
          <Button type={mode === "flat" ? "primary" : "default"} onClick={() => switchMode("flat")}>
            平铺 10 万行
          </Button>
          <Button type={mode === "tree" ? "primary" : "default"} onClick={() => switchMode("tree")}>
            树形数据
          </Button>
          <Button
            type={mode === "nested" ? "primary" : "default"}
            onClick={() => switchMode("nested")}
          >
            展开套表
          </Button>
          <Button
            disabled={mode === "flat"}
            onClick={() =>
              setExpandedKeys(mode === "tree" ? collectTreeKeys(treeRows) : nestedRows.map((row) => row.key))
            }
          >
            全部展开
          </Button>
          <Button disabled={mode === "flat"} onClick={() => setExpandedKeys([])}>
            全部收起
          </Button>
        </Space>
        <Space wrap size={16}>
          <span className="demo-switch">
            加载中
            <Switch size="small" checked={loading} onChange={setLoading} />
          </span>
          <span className="demo-switch">
            空数据
            <Switch size="small" checked={empty} onChange={setEmpty} />
          </span>
          <span className="demo-switch">
            分页
            <Switch size="small" checked={pagination} onChange={setPagination} />
          </span>
          <span className="demo-switch">
            边框 bordered
            <Switch size="small" checked={bordered} onChange={setBordered} />
          </span>
          <span className="demo-switch">
            表头圆角
            <Switch size="small" checked={headerRadius} onChange={setHeaderRadius} />
          </span>
          <span className="demo-switch">
            隐藏「列 1」
            <Switch size="small" checked={hideCol1} onChange={setHideCol1} />
          </span>
        </Space>
      </div>
      <div className="demo-table">
        <VirtualTable<DemoRow>
          key={mode}
          columns={columns}
          dataSource={dataSource}
          rowKey="key"
          loading={loading}
          bordered={bordered}
          headerBorderRadius={headerRadius}
          pagination={pagination ? { pageSize: 50, showSizeChanger: true, showTotal: (total) => `共 ${total} 条` } : false}
          expandable={expandable}
          height="100%"
        />
      </div>
    </div>
  );
};

export default App;
