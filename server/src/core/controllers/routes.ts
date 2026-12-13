import { ClientsFeature } from "../../features/clients/clients";
import { AuthorizationFeature } from "../../features/authorization/authorization";
import { SettingsFeature } from "../../features/settings/settings";

import { IntegrationsFeature } from "../../features/integrations/integrations";

import { StorageFeature } from "../../features/storage/storage";
import { WaiterShiftFeature } from "../../features/waiter_shift/waiter_shift";
import { OrdersFeature } from "../../features/orders/orders";
import { RecipeComposerFeature } from "../../features/recipe_composer/recipe_composer";


export const httpRoutes = [new AuthorizationFeature(), new SettingsFeature(), new IntegrationsFeature(), new StorageFeature(), new ClientsFeature(), new WaiterShiftFeature(), new OrdersFeature(), new RecipeComposerFeature()];
