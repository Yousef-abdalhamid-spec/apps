// open-next.config.ts
var override = {
  wrapper: "cloudflare-node",
  converter: "edge",
  proxyExternalRequest: "fetch",
  incrementalCache: "dummy",
  tagCache: "dummy",
  queue: "dummy"
};
var config = {
  default: { override },
  edgeExternals: ["node:crypto"],
  middleware: { external: true, override: { ...override, wrapper: "cloudflare-edge" } }
};
var open_next_config_default = config;
export {
  open_next_config_default as default
};
