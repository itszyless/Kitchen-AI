// Kitchen AI: adopts the UIScene life cycle in the generated iOS project.
//
// iOS 27 stops apps built with its SDK that do not use scenes. Expo SDK 57 ships
// ExpoAppSceneDelegate, but its project template does not use it yet. The result
// matches the SDK 58 template, so this plugin can be removed after that upgrade.
const { withAppDelegate, withInfoPlist } = require("expo/config-plugins");

function replaceOnce(source, pattern, replacement) {
  if (source.split(pattern).length !== 2) {
    throw new Error(
      `withIosSceneLifecycle: AppDelegate.swift no longer matches ${pattern}. ` +
        "Check whether the Expo template already supports scenes and remove this plugin if so.",
    );
  }
  return source.replace(pattern, () => replacement);
}

function adoptSceneDelegate(source) {
  if (source.includes("ExpoReactNativeFactoryProvider")) return source;

  let result = replaceOnce(
    source,
    /class AppDelegate: ExpoAppDelegate \{/,
    "class AppDelegate: ExpoAppDelegate, ExpoReactNativeFactoryProvider {",
  );
  // The scene delegate creates the window and starts React Native.
  result = replaceOnce(
    result,
    /#if os\(iOS\) \|\| os\(tvOS\)\n\s*window = UIWindow[\s\S]*?#endif\n\n/,
    "",
  );
  // ExpoAppSceneDelegate also forwards links to React Native.
  return replaceOnce(
    result,
    /\n {2}\/\/ Linking API\n[\s\S]*?\n\}\n\nclass ReactNativeDelegate/,
    "}\n\n@objc(SceneDelegate)\nclass SceneDelegate: ExpoAppSceneDelegate {\n}\n\nclass ReactNativeDelegate",
  );
}

module.exports = function withIosSceneLifecycle(config) {
  config = withAppDelegate(config, (mod) => {
    mod.modResults.contents = adoptSceneDelegate(mod.modResults.contents);
    return mod;
  });
  return withInfoPlist(config, (mod) => {
    mod.modResults.UIApplicationSceneManifest ??= {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: "Default Configuration",
            UISceneDelegateClassName: "$(PRODUCT_MODULE_NAME).SceneDelegate",
          },
        ],
      },
    };
    return mod;
  });
};
