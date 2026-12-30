import { getKitConfig } from "@rnx-kit/config";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import type {
  Deployment,
  DistributionPlugin,
  JSObject,
  PluginInterface,
} from "./types.ts";

type Plugin = [string, JSObject];

type DraftKitConfig = ReturnType<typeof getKitConfig> & {
  build?: {
    distribution?: Plugin;
  };
};

function loadPlugin(
  deployment: Deployment,
  [plugin, pluginConfig]: Partial<Plugin>,
  projectRoot: string
): Promise<DistributionPlugin> {
  if (deployment === "remote-first" && typeof plugin === "string") {
    const require = createRequire(import.meta.url);
    const modulePath = require.resolve(plugin, { paths: [projectRoot] });
    return import(pathToFileURL(modulePath).href).then((module) => {
      const loaded: PluginInterface = module.default || module;
      if (!loaded.distribution) {
        throw new Error(`'${plugin}' is not a valid distribution plugin`);
      }
      return loaded.distribution(pluginConfig);
    });
  }

  return import("./distribution/local.ts");
}

export function getDistribution(
  deployment: Deployment,
  projectRoot: string
): Promise<DistributionPlugin> {
  const kitConfig = getKitConfig({ cwd: projectRoot }) as DraftKitConfig;
  const distConfig = kitConfig?.build?.distribution;
  const plugin: Partial<Plugin> = Array.isArray(distConfig) ? distConfig : [];
  return loadPlugin(deployment, plugin, projectRoot);
}
