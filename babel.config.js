const fs = require("fs");
const path = require("path");

/** Exported icon name, aliases included, to its file. */
function iconFiles() {
  // The CommonJS entry is <package>/dist/cjs/lucide-react-native.js.
  const dist = path.dirname(path.dirname(require.resolve("lucide-react-native")));
  const index = fs.readFileSync(path.join(dist, "esm/lucide-react-native.mjs"), "utf8");
  const files = new Map();
  for (const [, names, file] of index.matchAll(/export \{([^}]*)\} from ['"]\.\/icons\/([^'"]+)\.mjs['"]/g))
    for (const [, name] of names.matchAll(/default as (\w+)/g)) files.set(name, file);
  return files;
}

/**
 * Turns `import { X } from "lucide-react-native"` into one import per icon, so
 * bundles hold only the icons in use. Names that are not icons are types.
 */
const oneImportPerIcon = ({ types: t }) => {
  const files = iconFiles();
  return {
    visitor: {
      ImportDeclaration(declaration) {
        const { node } = declaration;
        if (node.source.value !== "lucide-react-native" || !files.size) return;
        declaration.replaceWithMultiple(
          node.specifiers
            .filter((s) => t.isImportSpecifier(s) && files.has(s.imported.name))
            .map((s) =>
              t.importDeclaration(
                [t.importDefaultSpecifier(s.local)],
                t.stringLiteral("lucide-react-native/icons/" + files.get(s.imported.name)),
              ),
            ),
        );
      },
    },
  };
};

module.exports = (api) => {
  api.cache(true);
  return { presets: ["babel-preset-expo"], plugins: [oneImportPerIcon] };
};
