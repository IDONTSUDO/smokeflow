import { Outlet } from "react-router-dom";
import type { RouteObject } from "react-router-dom";
import { IconType } from "../ui/icon/icon";
import { Sidebar } from "../ui/navigation/sidebar";
import {
  ClientsScreen,
  ClientsScreenPath,
} from "../../features/clients/clients_screen";
import {
  OrdersScreen,
  OrdersScreenPath,
} from "../../features/orders/orders_screen";
import {
  ReportsScreen,
  ReportsScreenPath,
} from "../../features/reports/reports_screen";
import {
  ApiIntegrationsScreen,
  settingsCategories,
  SettingsScreen,
  SettingsScreenPath,
} from "../../features/settings/settings_screen";
import { FloorPlanEditor } from "../../features/settings/floor_plan_editor";
import {
  StorageScreen,
  StorageScreenPath,
} from "../../features/storage/storage_screen";
const sections = [
  { path: ReportsScreenPath, label: "Отчёты", icon: IconType.report, element: <ReportsScreen /> },
  { path: OrdersScreenPath, label: "Заказы", icon: IconType.order, element: <OrdersScreen /> },
  { path: ClientsScreenPath, label: "Клиенты", icon: IconType.clients, element: <ClientsScreen /> },
  { path: StorageScreenPath, label: "Склад", icon: IconType.storage, element: <StorageScreen /> },
  { path: SettingsScreenPath, label: "Настройки", icon: IconType.settings, element: <SettingsScreen />, bottom: true, end: false, children: [
    { path: settingsCategories.floorPlan.path, element: <FloorPlanEditor /> },
    { path: settingsCategories.integrations.path, element: <ApiIntegrationsScreen /> },
  ] },
];

export const privateRouters: RouteObject[] = [{
  element: (
    <div style={{ display: "grid", gridTemplateColumns: "clamp(64px, 10vw, 96px) minmax(0, 1fr)", minHeight: "100dvh" }}>
      <Sidebar items={sections} />
      <div style={{ minWidth: 0 }}><Outlet /></div>
    </div>
  ),
  children: sections.map(({ path, element, children }) => ({ path, element, children })),
}];
