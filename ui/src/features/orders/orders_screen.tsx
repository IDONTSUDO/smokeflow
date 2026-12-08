import { observer } from "mobx-react-lite";
import { useStore } from "../../core/helper/use_store";
import { CrudPage } from "../../core/ui/page/crud_page";
import { OrdersModel } from "./orders_model";
import { OrdersStore } from "./orders_store";

export const OrdersScreenPath = "/orders";

export const OrdersScreen = observer(() => {
  const store = useStore(OrdersStore);
  return (
    <>
      <CrudPage
        pageName="Заказы"
        isEditable={true}
        instanceModel={OrdersModel}
        missingKey={[]}
        store={store}
        replacedColumns={[{ name: "description", replace: "описание" }]}
        editableComponent={<> </>}
        feature={"orders"}
      />
    </>
  );
});
