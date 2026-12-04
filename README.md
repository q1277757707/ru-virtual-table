# ru-virtual-table

虚拟表格。样式对齐 antd Table，行虚拟化使用 `@virtuoso.dev/data-table`。

业务项目安装本包后直接引用，不需要再拷贝组件源码。

## 安装

```bash
npm install ru-virtual-table
```

`react`、`react-dom` 由业务项目自己提供。`antd`、`@virtuoso.dev/data-table` 是 peerDependency，npm 7 及以上会跟着装上；项目里已经有兼容版本时，沿用现有的即可。样式在打包时由 Sass 编译进产物，使用方不用安装 `sass`。

React 19 搭配 antd 5 时，再装官方补丁，并在入口引入一次：

```bash
npm install @ant-design/v5-patch-for-react-19
```

```tsx
import "@ant-design/v5-patch-for-react-19";
```

本地还没发到 npm 时，可以在业务项目里装目录：

```bash
npm install file:../ru-virtual-table
```

安装前先在本目录执行 `npm run build`。

## 使用

```tsx
import VirtualTable, { type TypeVirtualTableColumn } from "ru-virtual-table";

type Row = { id: string; name: string };

const columns: TypeVirtualTableColumn<Row>[] = [
  { title: "名称", dataIndex: "name", width: 200 },
];

export const Demo = () => (
  <VirtualTable<Row>
    rowKey="id"
    columns={columns}
    dataSource={[{ id: "1", name: "示例" }]}
    height={480}
  />
);
```

组件会自行引入 `@virtuoso.dev/data-table/styles.css`，使用方不用再引这份样式。表格颜色跟随外层 antd `ConfigProvider`。

## 脚本

| 命令 | 作用 |
| --- | --- |
| `npm run build` | 产出 `dist`（ESM、CJS、类型声明） |
| `npm run dev` | 打开本地调试示例 |
| `npm run dev:lib` | 监听源码并重新构建 |
| `npm run lint` | `tsc --noEmit` |

## 发布

```bash
npm run build
npm publish --registry <私有源地址>
```

包名是 `ru-virtual-table`。如果公共 npm 上已被占用，发布前改 `package.json` 的 `name`。
