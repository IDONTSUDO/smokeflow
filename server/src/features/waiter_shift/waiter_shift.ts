import { Prisma } from "@prisma/client";
import type { ClassConstructor } from "class-transformer";
import { FeatureHttpController } from "../../core/controllers/feature_http_controller";
import {
  AccessLevel, CallbackStrategyCreateDbModel, CallBackStrategyDeleteModelByQueryId, CallbackStrategyWithEmpty, CallbackStrategyWithValidationModel, HttpStrategyError, SubRouter,
} from "../../core/controllers/http_controller";
import { Result } from "../../core/helpers/result";
import { BillsModel, TimerModel, TimerTemplateModel, OrderModel, VisitModel, WaiterShiftEditModel, WaiterShiftModel } from "./waiter_shift_model";
import { shiftRepository } from "./waiter_shift_repository";

export const featureDbModel = "tableVisit";

export const timerTemplateDbModel = "timerTemplate";

class CreateTemplate extends CallbackStrategyCreateDbModel<TimerTemplateModel> {
  dbCollectionName = timerTemplateDbModel;
  validationModel = TimerTemplateModel;
  modelHelper({ name, minutes }: TimerTemplateModel) { return { name, minutes }; }
}

class DeleteTemplate extends CallBackStrategyDeleteModelByQueryId {
  dbCollectionName = timerTemplateDbModel;
  validationPageExpression = /^(?![1-9][0-9]{0,9}$)[\s\S]*$/;
}

const conflict = () => Result.error(new HttpStrategyError(409, "Проверьте стол, клиентов и остатки на складе."));
const unavailable = () => Result.error(new HttpStrategyError(503, "Смена временно недоступна."));

class ReadShift extends CallbackStrategyWithEmpty {
  dbCollectionName = featureDbModel;
  async call() {
    return (await shiftRepository.read()).fold(data => Result.ok(data), unavailable);
  }
}

class ReadVisits extends CallbackStrategyWithEmpty {
  dbCollectionName = featureDbModel;
  async call() {
    return (await shiftRepository.visits()).fold(data => Result.ok(data), unavailable);
  }
}

class ShiftAction<T> extends CallbackStrategyWithValidationModel<T> {
  dbCollectionName = featureDbModel;
  constructor(readonly validationModel: ClassConstructor<T>,
    private readonly execute: (model: T, userId: number) => ReturnType<typeof shiftRepository.occupy>) {
    super();
  }

  async call(model: T, userId: number) {
    return (await this.execute(model, userId)).fold(
      data => data ? Result.ok(data) : conflict(),
      error => error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2025", "P2018"].includes(error.code)
        ? conflict() : unavailable(),
    );
  }
}

export class WaiterShiftFeature extends FeatureHttpController {
  constructor() {
    super();
    this.subRoutes = [
      new SubRouter("/waiter-shift", new ReadShift(), AccessLevel.user, "GET"),
      new SubRouter("/waiter-shift/visits", new ReadVisits(), AccessLevel.user, "GET"),
      new SubRouter("/waiter-shift/occupy", new ShiftAction(WaiterShiftModel, shiftRepository.occupy), AccessLevel.user, "POST"),
      new SubRouter("/waiter-shift/bills", new ShiftAction(BillsModel, shiftRepository.split), AccessLevel.user, "POST"),
      new SubRouter("/waiter-shift/create-template", new CreateTemplate(), AccessLevel.user, "POST"),
      new SubRouter("/waiter-shift/delete-template", new DeleteTemplate(), AccessLevel.user, "POST"),
      new SubRouter("/waiter-shift/timer", new ShiftAction(TimerModel, shiftRepository.timer), AccessLevel.user, "POST"),
      new SubRouter("/waiter-shift/order", new ShiftAction(OrderModel, shiftRepository.order), AccessLevel.user, "POST"),
      new SubRouter("/waiter-shift/guests", new ShiftAction(WaiterShiftEditModel, shiftRepository.assign), AccessLevel.user, "PUT"),
      new SubRouter("/waiter-shift/close", new ShiftAction(VisitModel, shiftRepository.close), AccessLevel.user, "POST"),
    ];
  }
}
