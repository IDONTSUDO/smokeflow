import type { ComponentProps } from "react";

export const PanelButton = ({ style, disabled, ...props }: ComponentProps<"button">) => (
  <button type="button" disabled={disabled} {...props} style={{
    display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
    font: "inherit", fontSize: 13, fontWeight: 600, lineHeight: 1.3, padding: "8px 12px",
    minHeight: 36, borderRadius: 10, border: "1px solid #dce3ef", background: "#fff",
    color: "#304465", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.55 : 1,
    ...style,
  }} />
);

const paths = {
  clock: "M12 7v5l3 2 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0",
  back: "M20 12H4m7-7-7 7 7 7",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
  recipe: "M5 15h14v-4a4 4 0 0 0-3-7 5 5 0 0 0-8 0 4 4 0 0 0-3 7zm0 4h14",
  storage: "M3 7l9-5 9 5v10l-9 5-9-5zm0 0 9 5 9-5m-9 5v10M7.5 4.5l9 5",
  guests: "M15 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2",
  plus: "M5 12h14M12 5v14",
};

export const PanelIcon = ({ name }: { name: keyof typeof paths }) => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <path d={paths[name]} />
  </svg>
);
