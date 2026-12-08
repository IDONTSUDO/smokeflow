import * as React from "react";
import { IconType } from "./icon";

// Единый набор иконок для верхней навигации: сетка 24x24, контур 1.75px.
const paths: Partial<Record<IconType, React.ReactNode>> = {
  [IconType.clients]: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  [IconType.order]: (
    <>
      <rect x="8" y="2" width="8" height="4" rx="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="M12 11h4" />
      <path d="M12 16h4" />
      <path d="M8 11h.01" />
      <path d="M8 16h.01" />
    </>
  ),
  [IconType.report]: (
    <>
      <path d="M3 3v16a2 2 0 0 0 2 2h16" />
      <path d="M8 17v-4" />
      <path d="M13 17V9" />
      <path d="M18 17V5" />
    </>
  ),
};

export const NavIcon: React.FC<{
  type: IconType;
  color?: string;
  size?: number;
  style?: React.CSSProperties;
}> = ({ type, color, size = 24, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color ?? "currentColor"}
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    style={Object.assign({ display: "block" }, style)}
  >
    {paths[type]}
  </svg>
);
