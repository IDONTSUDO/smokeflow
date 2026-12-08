import { AuthorizationFeature } from "../../features/authorization/authorization";
import { SettingsFeature } from "../../features/settings/settings";

export const httpRoutes = [new AuthorizationFeature(), new SettingsFeature()];
