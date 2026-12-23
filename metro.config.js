const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
// The web build ships compressed copies of the interface font.
if (!config.resolver.assetExts.includes("woff2")) config.resolver.assetExts.push("woff2");

// Zod bundles its error messages in about fifty languages. The app shows its
// own messages, so only the English ones that Zod loads by default are kept.
const zod = path.sep + path.join("node_modules", "zod") + path.sep;
config.resolver.resolveRequest = (context, name, platform) => {
  const locales = context.originModulePath.includes(zod) && /\/locales\/index\.(c?js)$/.exec(name);
  return context.resolveRequest(
    context,
    locales ? name.replace(/index\.c?js$/, "en." + locales[1]) : name,
    platform,
  );
};

module.exports = config;
