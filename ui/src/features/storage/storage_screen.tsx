import { observer } from "mobx-react-lite";
import { useStore } from "../../core/helper/use_store";
import { CrudPage } from "../../core/ui/page/crud_page";
import { StorageModel } from "./storage_model";
import { StorageStore } from "./storage_store";

export const StorageScreenPath = "/storage";

export const StorageScreen = observer(() => {
  const store = useStore(StorageStore);
  return (
    <>
      <CrudPage
        pageName="Склад"
        isEditable={true}
        instanceModel={StorageModel}
        missingKey={[]}
        store={store}
        replacedColumns={[{ name: "description", replace: "описание" }]}
        editableComponent={<> </>}
        feature={"storage"}
      />
    </>
  );
});
