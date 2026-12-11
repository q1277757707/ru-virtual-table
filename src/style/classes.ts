import classNames from "classnames";

type ClassNameArg = string | false | null | undefined;

/** 与 virtual-table.scss 里的类名对应，组件只负责拼 class */
export const virtualTableStyles = {
  cx: (...args: ClassNameArg[]) => classNames(...args),
  shell: {
    root: "ru-vt-shell",
    body: "ru-vt-shell__body",
    table: "ru-vt-shell__table",
    spin: "ru-vt-shell__spin",
  },
  header: {
    table: "ru-vt-header",
    measure: "ru-vt-header__measure",
    split: "ru-vt-header__split",
    alignLeft: "ru-vt-header__align-left",
    alignCenter: "ru-vt-header__align-center",
    alignRight: "ru-vt-header__align-right",
  },
  cell: {
    table: "ru-vt-cell",
    body: "ru-vt-cell__body",
    attrs: "ru-vt-cell__attrs",
    ellipsis: "ru-vt-cell__ellipsis",
    alignLeft: "ru-vt-cell__align-left",
    alignCenter: "ru-vt-cell__align-center",
    alignRight: "ru-vt-cell__align-right",
    treeWrap: "ru-vt-cell__tree",
    indent: "ru-vt-cell__indent",
    treeContent: "ru-vt-cell__tree-content",
  },
  border: {
    frame: "ru-vt-border-frame",
    table: "ru-vt-border",
  },
  stickyShadow: {
    root: "ru-vt-sticky",
  },
  expandIcon: {
    box: "ru-vt-expand",
    spaced: "ru-vt-expand--spaced",
    button: "ru-vt-expand--button",
    expanded: "ru-vt-expand--expanded",
    collapsed: "ru-vt-expand--collapsed",
  },
  expandedRow: {
    table: "ru-vt-nested",
  },
  stripe: {
    root: "ru-vt-stripe",
  },
  pagination: {
    bar: "ru-vt-pagination",
    top: "ru-vt-pagination--top",
    bottom: "ru-vt-pagination--bottom",
    slot: "ru-vt-pagination__slot",
    left: "ru-vt-pagination--left",
    center: "ru-vt-pagination--center",
    right: "ru-vt-pagination--right",
  },
};
