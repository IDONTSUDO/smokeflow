import { ClientsFeature } from "../../features/clients/clients";
import { AuthorizationFeature } from "../../features/authorization/authorization";
import { SettingsFeature } from "../../features/settings/settings";

import { IntegrationsFeature } from "../../features/integrations/integrations";

import { StorageFeature } from "../../features/storage/storage";

export const httpRoutes = [new AuthorizationFeature(), new SettingsFeature(), new IntegrationsFeature(), new StorageFeature(), new ClientsFeature()];
