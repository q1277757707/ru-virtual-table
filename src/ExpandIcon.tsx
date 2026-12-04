import classNames from "classnames";
import type { FC, MouseEvent } from "react";
import { virtualTableStyles } from "./style";

export type TypeVirtualTableExpandIconProps = {
  expandable: boolean;
  expanded: boolean;
  onToggle: (event: MouseEvent<HTMLButtonElement>) => void;
};

const VirtualTableExpandIcon: FC<TypeVirtualTableExpandIconProps> = ({
  expandable,
  expanded,
  onToggle,
}) => {
  const styles = virtualTableStyles.expandIcon;

  if (!expandable) {
    return <span aria-hidden className={classNames(styles.box, styles.spaced)} />;
  }

  return (
    <button
      type="button"
      aria-label={expanded ? "收起" : "展开"}
      aria-expanded={expanded}
      className={classNames(
        styles.box,
        styles.button,
        expanded ? styles.expanded : styles.collapsed,
      )}
      onClick={onToggle}
    />
  );
};

export default VirtualTableExpandIcon;
