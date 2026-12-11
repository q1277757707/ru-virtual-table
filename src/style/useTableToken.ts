import { theme } from "antd";
import { ConfigContext } from "antd/es/config-provider";
import { useContext, useMemo, type CSSProperties } from "react";

export type TypeVirtualTableHeaderBorderRadius = boolean | number | string;

export type TypeVirtualTableTokenVars = CSSProperties & {
  height?: number | string;
};

const toHeaderRadiusCss = (
  value: TypeVirtualTableHeaderBorderRadius | undefined,
  tokenRadius: string,
) => {
  if (value === false || value === 0 || value === "0") return "0px";
  if (typeof value === "number") return `${value}px`;
  if (typeof value === "string" && value.trim()) return value;
  return tokenRadius;
};

export const useVirtualTableToken = (
  height: number | string,
  style?: CSSProperties,
  headerBorderRadius?: TypeVirtualTableHeaderBorderRadius,
) => {
  const { token } = theme.useToken();
  const { theme: themeConfig } = useContext(ConfigContext);
  const tableToken = (themeConfig?.components?.Table ?? {}) as Record<string, unknown>;

  const interactSize = token.controlInteractiveSize ?? 16;
  const lineWidth = token.lineWidth ?? 1;
  const expandIconHalfInner = interactSize / 2 - lineWidth;
  const expandIconSize = expandIconHalfInner * 2 + lineWidth * 3;
  const expandIconScale = interactSize / expandIconSize;
  const expandIconOffset = (token.paddingXXS ?? 4) - lineWidth;
  const headerRadius = toHeaderRadiusCss(headerBorderRadius, `${token.borderRadius}px`);

  const vars = useMemo<TypeVirtualTableTokenVars>(
    () =>
      ({
        height: typeof height === "number" ? `${height}px` : height,
        "--ru-vt-header-bg": "#F7F8FA",
        "--ru-vt-header-color": "#363636",
        "--ru-vt-header-font-weight": "600",
        "--ru-vt-header-border-color": "#EFEFEF",
        "--ru-vt-header-split": "#EFEFEF",
        "--ru-vt-header-radius": headerRadius,
        "--ru-vt-color-text": (tableToken.colorText as string) ?? token.colorText,
        "--ru-vt-border-color": "#F1F1F1",
        "--ru-vt-shadow-color": token.colorSplit,
        "--ru-vt-shadow-duration": token.motionDurationSlow,
        "--ru-vt-radius": `${token.borderRadius}px`,
        "--ru-vt-font-size": `${(tableToken.cellFontSize as number) ?? token.fontSize}px`,
        "--ru-vt-row-hover-bg": (tableToken.rowHoverBg as string) ?? token.colorPrimaryBg,
        "--ru-vt-row-striped-bg": token.colorFillAlter,
        "--ru-vt-cell-bg": token.colorBgContainer,
        "--ru-vt-cell-padding-x": `${(tableToken.cellPaddingInline as number) ?? token.padding}px`,
        "--ru-vt-cell-padding-y": `${(tableToken.cellPaddingBlock as number) ?? token.paddingSM}px`,
        "--ru-vt-line-height": String(token.lineHeight),
        "--ru-vt-expand-icon-bg": token.colorBgContainer,
        "--ru-vt-expand-icon-size": `${expandIconSize}px`,
        "--ru-vt-expand-icon-scale": String(expandIconScale),
        "--ru-vt-expand-icon-half": `${expandIconHalfInner}px`,
        "--ru-vt-expand-icon-offset": `${expandIconOffset}px`,
        ...style,
      }) as TypeVirtualTableTokenVars,
    [
      expandIconHalfInner,
      expandIconOffset,
      expandIconScale,
      expandIconSize,
      headerRadius,
      height,
      style,
      tableToken,
      token,
    ],
  );

  return vars;
};
