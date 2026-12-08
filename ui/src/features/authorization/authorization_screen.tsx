import { observer } from "mobx-react-lite";
import { useStore } from "../../core/helper/use_store";
import { AuthorizationStore } from "./authorization_store";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { InputV3 } from "../../core/ui/input/input_v3";
import { Button, ButtonType } from "../../core/ui/button/Button";

export const AuthorizationScreenPath = "/auth";

export const AuthorizationScreen = observer(() => {
  const store = useStore(AuthorizationStore);
  const navigate = useNavigate();
  useEffect(() => {
    store.init(navigate);
  }, []);
  return (
    <>
      <div
        style={{
          height: "100%",
          width: "100%",
          alignContent: "center",
          justifyItems: "center",
        }}
      >
        <div style={{ width: "30%", minWidth: "300px" }}>
          <div style={{ height: 10 }} />
          <InputV3
            placeholder={"Логин"}
            onChange={(text) => store.updateForm({ login: text })}
          />
          <div style={{ height: 10 }} />
          <InputV3
            onChange={(text) => store.updateForm({ password: text })}
            placeholder={"Пароль"}
          />
          <div style={{ height: 10 }} />
          <Button
            onClick={() => store.onClickAuthButton()}
            text="Авторизация"
            type={ButtonType.gray}
          />
        </div>
      </div>
    </>
  );
});
