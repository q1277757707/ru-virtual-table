import { columnWidthOverrides$, usePublisher } from "@virtuoso.dev/data-table";
import { useLayoutEffect, useRef, type FC } from "react";

type TypeColumnWidthSeedProps = {
  widths: ReadonlyMap<string, number>;
};

/** 把已知列宽写进 Virtuoso，避免列滚进视口时才测量并重排整表。 */
const ColumnWidthSeed: FC<TypeColumnWidthSeedProps> = ({ widths }) => {
  const publish = usePublisher(columnWidthOverrides$);
  const publishedRef = useRef<ReadonlyMap<string, number> | null>(null);

  useLayoutEffect(() => {
    if (publishedRef.current === widths) return;
    publishedRef.current = widths;
    publish(new Map(widths));
  }, [publish, widths]);

  return null;
};

export default ColumnWidthSeed;
