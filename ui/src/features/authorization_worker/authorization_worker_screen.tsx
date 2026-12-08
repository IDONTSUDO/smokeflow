import { observer } from "mobx-react-lite";
import { useStore } from "../../core/helper/use_store";
import { AuthorizationWorkerStore } from "./authorization_worker_store";

export const AuthorizationWorkerScreenPath = "todo";

export const AuthorizationWorkerScreen = observer(() => {
  const store = useStore(AuthorizationWorkerStore);
  return <></>;
});
