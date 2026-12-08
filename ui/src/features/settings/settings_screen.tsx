import { Link, NavLink, Outlet, useMatch } from "react-router-dom";

export const SettingsScreenPath = "/settings";

export const settingsCategories = {
  floorPlan: { path: "floor-plan", label: "План зала" },
  integrations: { path: "integrations", label: "Интеграции с внешними API" },
};

export const SettingsScreen = () => {
  const match = useMatch(`${SettingsScreenPath}/:category`);
  const activeCategory = Object.values(settingsCategories).find(({ path }) => path === match?.params.category);

  return (
    <main style={{
      maxWidth: 1140, margin: "0 auto", padding: "clamp(16px, 4vw, 40px)",
      color: "#17243a", fontFamily: "Manrope, system-ui, sans-serif",
    }}>
      <h1 style={{ margin: "0 0 12px", color: "inherit", fontSize: "clamp(25px, 4vw, 36px)", fontWeight: 700 }}>
        Настройки
      </h1>
      {activeCategory && (
        <nav aria-label="Хлебные крошки" style={{ fontSize: 14, marginBottom: 14 }}>
          <ol style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 8, listStyle: "none", padding: 0, margin: 0 }}>
            <li><Link to={SettingsScreenPath} style={{ color: "#475b77" }}>Настройки</Link></li>
            <li aria-current="page"><span aria-hidden="true" style={{ marginRight: 8, color: "#63738a" }}>›</span>{activeCategory.label}</li>
          </ol>
        </nav>
      )}
      <nav aria-label="Категории настроек" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
        {Object.values(settingsCategories).map(({ path, label }) => (
          <NavLink
            key={path}
            to={`${SettingsScreenPath}/${path}`}
            end
            style={({ isActive }) => ({
              padding: "8px 12px", borderRadius: 8, textDecoration: "none", fontSize: 14, fontWeight: 600,
              border: `1px solid ${isActive ? "#2563eb" : "#dce5f0"}`,
              background: isActive ? "#eaf2ff" : "#fff", color: isActive ? "#1d4ed8" : "#24334a",
            })}
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </main>
  );
};

export const ApiIntegrationsScreen = () => (
  <section aria-label={settingsCategories.integrations.label} style={{ padding: 16, border: "1px solid #dce5f0", borderRadius: 12 }}>
    <p style={{ margin: 0, color: "#475b77" }}>Подключённых внешних API пока нет.</p>
  </section>
);
