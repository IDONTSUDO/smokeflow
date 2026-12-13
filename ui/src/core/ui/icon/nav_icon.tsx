import * as React from "react";
import { IconType } from "./icon";

// Единый набор иконок для навигации: сетка 24x24, контур 1.75px.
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
  [IconType.storage]: (
    <>
      <path d="M3 9 12 4l9 5v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" />
      <path d="M7 20v-8h10v8M7 16h10" />
    </>
  ),
  [IconType.waiterShift]: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 6v6l4 2" />
    </>
  ),
  [IconType.recipes]: (
    <>
      <path d="M5 17V5a2 2 0 0 1 2-2h12v18H7a2 2 0 0 1 0-4h12" />
      <path d="M9 8h6M9 12h4" />
    </>
  ),
  [IconType.exit]: (
    <>
      <path d="M11 4H5v16h6M10 12h10M16 8l4 4-4 4" />
    </>
  ),
  [IconType.settings]: (
    <>
      <path d="M4 6h16M4 12h16M4 18h16" />
      <circle cx="8" cy="6" r="2" fill="#151425" />
      <circle cx="16" cy="12" r="2" fill="#151425" />
      <circle cx="10" cy="18" r="2" fill="#151425" />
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
    aria-hidden="true"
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
