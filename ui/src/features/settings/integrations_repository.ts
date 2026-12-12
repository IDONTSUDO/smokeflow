import { z } from 'zod';

import { Result } from '../../core/helper/result';
import {
 HttpMethod, HttpRepository,
} from '../../core/repository/http_repository';

export type MessengerProvider = 'telegram' | 'max';
export type IntegrationSettings = { chatId: string; token?: string };

const summarySchema = z.object({ chatId: z.string(), hasToken: z.boolean() });
type IntegrationSummary = z.infer<typeof summarySchema>;
const http = new HttpRepository();

const request = async (
  provider: MessengerProvider,
  method: HttpMethod,
  message: string,
  settings?: IntegrationSettings,
): Promise<Result<string, IntegrationSummary>> =>
  (await http._jsonRequest<unknown>(method, `/settings/integrations/${provider}`, settings)).fold(
    (data) => {
      const summary = summarySchema.safeParse(data);

      return summary.success ? Result.ok(summary.data) : Result.error(message);
    },
    ({ status }) => Result.error(status === 401 ? 'Войдите в учётную запись заново.' : message),
  );

export const integrationsRepository = {
  read: (provider: MessengerProvider) => request(provider, HttpMethod.GET, 'Не удалось загрузить настройки.'),
  save: (provider: MessengerProvider, settings: IntegrationSettings) =>
    request(provider, HttpMethod.PUT, 'Не удалось сохранить настройки.', settings),
};
