import "dotenv/config";
import "reflect-metadata";
import { App } from "./core/controllers/app";
import { extensions } from "./core/extensions/extensions";
import { httpRoutes } from "./core/controllers/routes";
import { PrivateSocketSubscriber } from "./core/controllers/private_socket_subscriber";
import { authorizationRepository } from "./features/authorization/authorization_repository";

extensions();

const socketSubscribers: PrivateSocketSubscriber<any>[] = [
  // new SocketSubscriber(gptChatPresentation, "gpt"),
  // new SocketSubscriber(tasksSocketFeature, "current/task/lenght"),
  // new PrivateSocketSubscriber(tasksSocketFeature, "current/task/lenght"),
];

(async () => {
  await (await authorizationRepository.ensureRoot()).fold(
    async () => {
      new App(
        await Promise.all(httpRoutes.map((route) => route.call())),
        socketSubscribers,
      ).listen();
    },
    async (error) => {
      console.error("Не удалось подготовить учётную запись root.", error);
      process.exitCode = 1;
    },
  );
})();
