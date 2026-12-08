import { observer } from "mobx-react-lite";
import { useStore } from "../../core/helper/use_store";
import { CrudPage } from "../../core/ui/page/crud_page";
import { ReportsModel } from "./reports_model";
import { ReportsStore } from "./reports_store";

export const ReportsScreenPath = "/reports";

export const ReportsScreen = observer(() => {
  const store = useStore(ReportsStore);
  return (
    <>
      <CrudPage
        pageName="Отчёты"
        isEditable={true}
        instanceModel={ReportsModel}
        missingKey={[]}
        store={store}
        replacedColumns={[{ name: "description", replace: "описание" }]}
        editableComponent={<> </>}
        feature={"reports"}
      />
    </>
  );
});
