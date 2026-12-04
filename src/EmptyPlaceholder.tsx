import { Empty } from "antd";
import type { FC, ReactNode } from "react";

export type TypeVirtualTableEmptyContext = {
  emptyText?: ReactNode;
};

const VirtualTableEmpty: FC<{ context: TypeVirtualTableEmptyContext }> = ({ context }) => {
  return (
    <div className="flex h-full items-center justify-center py-10">
      <Empty
        image="/icons/table-empty.png"
        className="h-[160px] w-[160px]"
        styles={{
          image: {
            width: 160,
            height: 160,
          },
        }}
        description={context.emptyText ?? "暂无数据"}
      />
    </div>
  );
};

export default VirtualTableEmpty;
