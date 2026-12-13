import { Navigate, Outlet } from "react-router-dom";
import type { RouteObject } from "react-router-dom";
import { observer } from "mobx-react-lite";
import { AuthorizationScreenPath } from "../../features/authorization/authorization_screen";
import { useStore } from "../helper/use_store";
import { SessionStore } from "../store/session_store";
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
  settingsCategories,
  SettingsScreen,
  SettingsScreenPath,
} from "../../features/settings/settings_screen";
import { ApiIntegrationsScreen } from "../../features/settings/api_integrations_screen";
import { FloorPlanEditor } from "../../features/settings/floor_plan_editor";
import {
  StorageScreen,
  StorageScreenPath,
} from "../../features/storage/storage_screen";
import { RecipeScreen, RecipeScreenPath } from "../../features/recipe/recipe_screen";
import { WaiterShiftScreen, WaiterShiftScreenPath } from "../../features/waiter_shift/waiter_shift_screen";

const sections = [
  {
    path: ReportsScreenPath,
    label: "Отчёты",
    icon: IconType.report,
    element: <ReportsScreen />,
  },
  {
    path: OrdersScreenPath,
    label: "Заказы",
    icon: IconType.order,
    element: <OrdersScreen />,
  },
  {
    path: ClientsScreenPath,
    label: "Клиенты",
    icon: IconType.clients,
    element: <ClientsScreen />,
  },
  {
    path: StorageScreenPath,
    label: "Склад",
    icon: IconType.storage,
    element: <StorageScreen />,
  },
  {
    path: WaiterShiftScreenPath,
    label: "Рабочая смена",
    icon: IconType.waiterShift,
    element: <WaiterShiftScreen />,
  },
  {
    path: RecipeScreenPath,
    label: "Рецепты",
    icon: IconType.recipes,
    element: <RecipeScreen />,
  },
  {
    path: SettingsScreenPath,
    label: "Настройки",
    icon: IconType.settings,
    element: <SettingsScreen />,
    bottom: true,
    end: false,
    children: [
      { path: settingsCategories.floorPlan.path, element: <FloorPlanEditor /> },
      {
        path: settingsCategories.integrations.path,
        element: <ApiIntegrationsScreen />,
      },
    ],
  },
];

const PrivateLayout = observer(() => {
  const session = useStore(SessionStore);
  if (!session.authenticated)
    return <Navigate to={AuthorizationScreenPath} replace />;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "clamp(64px, 10vw, 96px) minmax(0, 1fr)",
        minHeight: "100dvh",
      }}
    >
      <Sidebar
        items={sections}
        onLogout={session.logout}
        logoutError={session.error}
      />
      <div style={{ minWidth: 0 }}>
        <Outlet />
      </div>
    </div>
  );
});

export const privateRouters: RouteObject[] = [
  {
    element: <PrivateLayout />,
    children: sections.map(({ path, element, children }) => ({
      path,
      element,
      children,
    })),
  },
];
