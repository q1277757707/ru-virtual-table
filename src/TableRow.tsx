import { type RowComponentProps } from "@virtuoso.dev/data-table";
import { forwardRef, type ReactNode } from "react";
import { isNestedTableRow, type TypeNestedTableRow } from "./nestedRows";

export type TypeVirtualTableRowContext<T = unknown> = {
  emptyText?: ReactNode;
  getItem: (index: number) => T | TypeNestedTableRow | undefined;
};

type TypeVirtualTableRowProps = RowComponentProps & {
  context?: TypeVirtualTableRowContext<any>;
  className?: string;
};

const getStripeClass = (index: number | undefined) => {
  if (typeof index !== "number") return undefined;
  return index % 2 === 1 ? "ru-vt__row--odd" : "ru-vt__row--even";
};

const joinClassName = (...names: Array<string | undefined | false>) =>
  names.filter(Boolean).join(" ") || undefined;

const VirtualTableRow = forwardRef<HTMLDivElement, TypeVirtualTableRowProps>(
  ({ context, children, style, className, ...rest }, ref) => {
    const index = rest["data-index"];
    const item = context?.getItem(index);
    const nestedItem = isNestedTableRow(item) ? item : undefined;

    return (
      <div
        ref={ref}
        className={joinClassName(
          getStripeClass(index),
          nestedItem?.__ruVtNestedHeader && "ru-vt__nested-header",
          nestedItem && !nestedItem.__ruVtNestedHeader && "ru-vt__nested-row",
          nestedItem?.__ruVtNestedLast && "ru-vt__nested-offset-last",
          className,
        )}
        style={style}
        {...rest}
      >
        {children}
      </div>
    );
  },
);

VirtualTableRow.displayName = "VirtualTableRow";

export default VirtualTableRow;
