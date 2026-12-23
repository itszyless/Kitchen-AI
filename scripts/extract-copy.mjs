// Collects user-facing English copy from src for translation.
// Template literals become keys with {0}, {1} placeholders.
import ts from "typescript";
import fs from "node:fs";
import path from "node:path";

const copy = new Set();
const skipDirs = new Set(["i18n"]);
const skipFiles = new Set(["foodVocabulary.ts", "recipeTimes.ts", "nutrition-estimate.ts", "languages.ts"]);
const looksLikeCopy = (v) =>
  v.length > 1 &&
  /[A-Za-z]/.test(v) &&
  !v.includes("://") &&
  !/^(@\/|\.\.?\/|#|\/)/.test(v) &&
  !/^(rgba?|hsla?)\(/.test(v) &&
  !/^\d+px\b/.test(v) &&
  !/^[a-z][a-zA-Z0-9_\-.:]*$/.test(v) && // identifiers, style values, keys
  !/^[A-Z0-9_]+$/.test(v) && // CONSTANTS
  !/^[a-z]+(-[a-z]+)+$/.test(v) &&
  !/^(SF|data:|image\/|application\/|\*\.)/.test(v) &&
  !/[|\\]/.test(v) && // regular expressions
  !/^[\w.-]+\/[\w./-]*$/.test(v) && // paths and hosts
  !/^M[\d.\s]+[LHVCZA]/.test(v) && // SVG paths
  !/^(rotate|url|meta)[([]/.test(v) && // SVG and DOM references
  !/^[a-z]+[-:]?\{0\}/.test(v) && // generated ids such as "week-{0}"
  !/^\{0\}(\/|kg$|lb$|leaf$)/.test(v) && // paths and unit suffixes
  !/^(cook-translation|\(pointer)/.test(v);
const propNames = new Set([
  "pathname", "name", "id", "key", "testID", "nativeID", "contentFit",
  "keyboardType", "autoCapitalize", "textContentType", "autoComplete",
  "accessibilityRole", "role", "returnKeyType", "fontFamily", "fontWeight",
  "behavior", "mode", "resizeMode", "cachePolicy", "facing", "action",
]);
function inStyle(node) {
  for (let n = node.parent; n; n = n.parent) {
    if (ts.isJsxAttribute(n) && /style|Color$|color$/i.test(n.name.getText())) return true;
    if (ts.isPropertyAssignment(n) && /^(style|transform|boxShadow)$/.test(n.name.getText())) return true;
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n) || ts.isLiteralTypeNode(n)) return true;
    if (ts.isCallExpression(n) && /^(require|import|z\.|router\.|Linking|fetch|console|createId|useLocalSearchParams|AsyncStorage)/.test(n.expression.getText())) return true;
  }
  return false;
}
function add(value) {
  const v = value.replace(/\s+/g, " ").trim();
  if (looksLikeCopy(v)) copy.add(v);
}
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) walk(file);
      continue;
    }
    if (!/\.tsx?$/.test(file) || skipFiles.has(entry.name)) continue;
    const source = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, file.endsWith("tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const visit = (node) => {
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
        const parent = node.parent;
        const isPropName = parent && ts.isPropertyAssignment(parent) && parent.name === node;
        const attr = parent && ts.isJsxAttribute(parent) ? parent.name.getText() : null;
        const prop = parent && ts.isPropertyAssignment(parent) ? parent.name.getText() : null;
        if (!isPropName && !inStyle(node) && !propNames.has(attr) && !propNames.has(prop) && !(parent && ts.isElementAccessExpression(parent)) && !(parent && ts.isBinaryExpression(parent) && /===|!==/.test(parent.operatorToken.getText())) && !(parent && ts.isCaseClause(parent)))
          add(node.text);
      } else if (
        ts.isBinaryExpression(node) &&
        node.operatorToken.kind === ts.SyntaxKind.PlusToken &&
        !(ts.isBinaryExpression(node.parent) && node.parent.operatorToken.kind === ts.SyntaxKind.PlusToken) &&
        !inStyle(node)
      ) {
        // "a + ' servings'" chains become "{0} servings".
        const parts = [];
        const flat = (n) => {
          if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken) {
            flat(n.left);
            flat(n.right);
          } else parts.push(n);
        };
        flat(node);
        let slot = 0;
        const key = parts
          .map((n) => (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) ? n.text : `{${slot++}}`))
          .join("");
        if (slot && slot < 4 && /[A-Za-z]{2}/.test(key.replace(/\{\d+\}/g, ""))) add(key);
      } else if (ts.isJsxText(node)) {
        const kids = node.parent && ts.isJsxElement(node.parent) ? node.parent.children : [];
        if (kids.length > 1 && kids.every((k) => ts.isJsxText(k) || (ts.isJsxExpression(k) && k.expression && !ts.isJsxElement(k.expression) && !ts.isConditionalExpression(k.expression) && !ts.isBinaryExpression(k.expression))) && kids[0] === node.parent.children.find((k) => ts.isJsxText(k))) {
          let slot = 0;
          const key = kids.map((k) => (ts.isJsxText(k) ? k.text : `{${slot++}}`)).join("");
          if (slot && slot < 4) add(key);
        }
        add(node.text);
      } else if (ts.isTemplateExpression(node) && !inStyle(node)) {
        let key = node.head.text;
        node.templateSpans.forEach((span, i) => (key += `{${i}}` + span.literal.text));
        if (/[A-Za-z]{2}/.test(key.replace(/\{\d+\}/g, ""))) add(key);
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
}
walk("src");
const out = process.argv[2] ?? ".expo/ui-copy.json";
fs.writeFileSync(out, JSON.stringify([...copy].sort(), null, 2));
console.log(`${copy.size} source strings extracted to ${out}`);
