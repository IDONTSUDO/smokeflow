import { NavLink } from "react-router-dom";
import { IconType } from "../icon/icon";
import { NavIcon } from "../icon/nav_icon";

export type SidebarItem = {
  path: string;
  label: string;
  icon: IconType;
  bottom?: boolean;
  end?: boolean;
};

export const Sidebar = ({ items, onLogout, logoutError }: {
  items: readonly SidebarItem[];
  onLogout: () => void;
  logoutError: string;
}) => (
  <aside style={{
    position: "sticky", top: 0, alignSelf: "start", height: "100dvh", boxSizing: "border-box",
    display: "flex", flexDirection: "column", gap: 20, padding: "14px 6px", overflowY: "auto",
    background: "#151425", borderRight: "1px solid #2d2a42", fontFamily: "Manrope, system-ui, sans-serif",
  }}>
    <img
      src={`${import.meta.env.BASE_URL}icons/favicon.svg`}
      alt="smokeflow"
      width={42}
      height={42}
      style={{ alignSelf: "center", flexShrink: 0, borderRadius: 12, outline: "1px solid #48415e" }}
    />
    <nav aria-label="Основное меню" style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
      {items.map(({ path, label, icon, bottom, end = true }) => (
        <NavLink
          key={path}
          to={path}
          end={end}
          style={({ isActive }) => ({
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
            gap: 5, padding: "8px 1px", minHeight: 54, boxSizing: "border-box",
            marginTop: bottom ? "auto" : 0, borderRadius: 9, textDecoration: "none",
            color: isActive ? "#e9e2ff" : "#b8b4cf", background: isActive ? "#312846" : "transparent",
            border: `1px solid ${isActive ? "#675485" : "transparent"}`,
            fontSize: "clamp(10px, 1.4vw, 12px)", fontWeight: 600, lineHeight: 1.2,
          })}
        >
          <NavIcon type={icon} size={22} />
          <span style={{ textAlign: "center" }}>{label}</span>
        </NavLink>
      ))}
    </nav>
    <div style={{ display: "grid", gap: 6 }}>
      <button type="button" onClick={onLogout} style={{
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        gap: 5, minHeight: 50, padding: "8px 2px", borderRadius: 9, border: "1px solid #554465",
        color: "#e9e2ff", background: "#211b30", fontSize: "clamp(10px, 1.4vw, 12px)",
        fontFamily: "inherit", fontWeight: 600, cursor: "pointer",
      }}>
        <NavIcon type={IconType.exit} size={22} />
        Выйти
      </button>
      {logoutError && <p role="alert" style={{ margin: 0, color: "#ffd6dd", fontSize: 11 }}>{logoutError}</p>}
    </div>
  </aside>
);
