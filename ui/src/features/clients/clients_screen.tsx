import { observer } from "mobx-react-lite";
import { useStore } from "../../core/helper/use_store";
import { CrudPage } from "../../core/ui/page/crud_page";
import { ClientsModel } from "./clients_model";
import { ClientsStore } from "./clients_store";

export const ClientsScreenPath = "/clients";

export const ClientsScreen = observer(() => {
  const store = useStore(ClientsStore);
  return (
    <>
      <CrudPage
        pageName="Клиенты"
        isEditable={true}
        instanceModel={ClientsModel}
        missingKey={[]}
        store={store}
        replacedColumns={[{ name: "description", replace: "описание" }]}
        editableComponent={<> </>}
        feature={"clients"}
      />
    </>
  );
});
