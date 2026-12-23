// Checks the main guest flows against a running web build and saves screenshots.
//   npm run export && npx serve dist -s -l 8081   (or: npm run web)
//   node scripts/check-ui.mjs [comma,separated,checks]
// COOK_PREVIEW_URL, CHROME_PATH and UI_EVIDENCE_DIR override the defaults.
// Each check uses its own browser profile. Remote photos are replaced, so no
// image host is contacted and results do not depend on the network.
import { chromium } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const B = process.env.COOK_PREVIEW_URL || "http://localhost:8081";
const out =
  process.env.UI_EVIDENCE_DIR || path.join(os.tmpdir(), "kitchen-ai-ui");
await mkdir(out, { recursive: true });
const photo = await readFile(
  new URL("../assets/images/brand/icon-light.png", import.meta.url),
);
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
);
let failed = 0;

async function run(name, check) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.route(/unsplash|themealdb|openfoodfacts/, (route) =>
    route.request().resourceType() === "image"
      ? route.fulfill({ body: photo, contentType: "image/png" })
      : route.abort(),
  );
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      !/Failed to load resource|ERR_/.test(message.text())
    )
      errors.push(message.text().slice(0, 200));
  });
  try {
    await check(page, context);
    if (errors.length)
      throw new Error("Console errors: " + errors.slice(0, 3).join(" | "));
    console.log("ok   " + name);
  } catch (error) {
    failed++;
    console.log(
      "FAIL " +
        name +
        ": " +
        String(error.message).split("\n").slice(0, 3).join(" "),
    );
    await page.screenshot({ path: `${out}/${name}-failed.png` });
  }
  await context.close();
}

const st = (p) =>
  p.evaluate(() => JSON.parse(localStorage.getItem("cook-local-v1")).state);
const seed = (p, x = {}) =>
  p.addInitScript((x) => {
    if (!localStorage.getItem("cook-local-v1"))
      localStorage.setItem(
        "cook-local-v1",
        JSON.stringify({
          version: 2,
          state: { onboarded: true, shoppingHintSeen: true, ...x },
        }),
      );
  }, x);
const btn = (p, n) =>
  p
    .getByRole("button", { name: n, exact: typeof n === "string" })
    .locator("visible=true")
    .first();
const jobs = [
  [
    "onboarding",
    async (p) => {
      await p.goto(B + "/");
      await btn(p, "Get started").click();
      let last = "";
      for (let i = 0; i < 30 && /setup|onboarding/.test(p.url()); i++) {
        await p.waitForTimeout(420);
        const h = (await p.locator("body").innerText())
          .slice(0, 90)
          .replace(/\n/g, " / ");
        await p.screenshot({
          path: `${out}/setup-${String(i).padStart(2, "0")}.png`,
        });
        if (h === last) throw Error("stuck " + i + " " + h);
        last = h;
        const ud = p.getByRole("button", { name: "Use this date" });
        if (await ud.count()) {
          await ud.click();
          await p.waitForTimeout(200);
        }
        const cp = p.getByText("Choose your country", { exact: true });
        if (await cp.count()) {
          await cp.click();
          await p.waitForTimeout(400);
          await p.getByPlaceholder(/Search countr/).fill("Germany");
          await p.waitForTimeout(300);
          await p.getByText("Germany", { exact: true }).last().click();
          await p.waitForTimeout(400);
        }
        const c = p
          .getByRole("button", {
            name: /^(Continue|Finish|Start|Explore|Let’s|See|Done|Go to|Save my plan|Looks)/,
          })
          .locator("visible=true")
          .last();
        if (!(await c.count()) || !(await c.isEnabled())) {
          const o = p
            .locator("[role=radio],[role=checkbox]")
            .locator("visible=true");
          if (await o.count()) await o.first().click();
          else throw Error("no option " + i + " " + h);
          await p.waitForTimeout(120);
        }
        await c.click();
      }
      await p.waitForTimeout(600);
      const s = await st(p);
      if (!s.onboarded) throw Error("not onboarded");
      await p.screenshot({ path: `${out}/after-setup.png` });
    },
  ],
  [
    "tabs",
    async (p) => {
      await seed(p);
      await p.goto(B + "/");
      for (const [n, u] of [
        ["Recipes", "discover"],
        ["Diary", "diary"],
        ["Pantry", "pantry"],
        ["Profile", "profile"],
        ["Home", "$"],
      ]) {
        await p
          .getByRole("tab", { name: n })
          .or(p.getByRole("link", { name: n, exact: true }))
          .or(p.getByRole("button", { name: n, exact: true }))
          .locator("visible=true")
          .first()
          .click();
        await p.waitForURL(new RegExp(u));
      }
    },
  ],
  [
    "pantry-add",
    async (p) => {
      await seed(p);
      await p.goto(B + "/add");
      await p.getByPlaceholder(/Food, brand/).fill("garlic");
      await p.waitForTimeout(400);
      await p
        .getByRole("button", { name: /Garlic/ })
        .first()
        .click();
      await p.waitForTimeout(400);
      await p.screenshot({ path: `${out}/pantry-add-sheet.png` });
      await p
        .getByRole("button", { name: /^Add/ })
        .locator("visible=true")
        .last()
        .click();
      await p.waitForTimeout(400);
      const s = await st(p);
      if (!s.pantry.length) throw Error("no item");
    },
  ],
  [
    "log-food",
    async (p) => {
      await seed(p);
      await p.goto(B + "/log");
      await p.getByPlaceholder(/Search foods/).fill("banana");
      await p.waitForTimeout(900);
      await p.screenshot({ path: `${out}/log-search.png` });
      await p
        .getByRole("button", { name: /banana/i })
        .first()
        .click();
      await p.waitForTimeout(500);
      await p.screenshot({ path: `${out}/log-sheet.png` });
      if (!(await st(p)).diary.length) {
        await p
          .getByRole("button", { name: /^(Add|Log)/ })
          .locator("visible=true")
          .last()
          .click();
        await p.waitForTimeout(400);
      }
      if (!(await st(p)).diary.length) throw Error("not logged");
    },
  ],
  [
    "log-manual",
    async (p) => {
      await seed(p);
      await p.goto(B + "/log");
      await p.getByText("Enter it yourself").click();
      await p.waitForTimeout(500);
      await p.screenshot({ path: `${out}/log-manual.png` });
    },
  ],
  [
    "shopping",
    async (p) => {
      await seed(p, {
        shopping: [
          {
            id: "a",
            ingredientId: "feta",
            name: "Feta",
            quantity: 50,
            unit: "g",
            checked: false,
          },
        ],
      });
      await p.goto(B + "/shopping");
      await p.getByRole("checkbox").first().click();
      await p.waitForTimeout(300);
      if (!(await st(p)).shopping[0].checked) throw Error("unchecked");
      await p
        .getByRole("button", { name: /Remove|Delete/ })
        .first()
        .click();
      await btn(p, /^Undo/).click();
      await p.waitForTimeout(200);
      if ((await st(p)).shopping.length !== 1) throw Error("undo");
      await btn(p, /in pantry/).click();
      await p.waitForTimeout(400);
      if ((await st(p)).pantry.length !== 1) throw Error("pantry");
    },
  ],
  [
    "cook",
    async (p) => {
      await seed(p);
      await p.goto(B + "/recipe/sunshine-pasta");
      await btn(p, "Start cooking").click();
      await p.waitForURL(/cook/);
      await btn(p, "Start cooking").click();
      await p.waitForTimeout(500);
      await p.screenshot({ path: `${out}/cook-step.png` });
      for (let i = 0; i < 3; i++) {
        await btn(p, /^Next/).click();
        await p.waitForTimeout(500);
      }
      await p.screenshot({ path: `${out}/cook-last.png` });
      await btn(p, /Finish|done/i).click();
      await p.waitForTimeout(900);
      await p.screenshot({ path: `${out}/cook-done.png` });
      const s = await st(p);
      if (!s.completed) throw Error("not counted " + Object.keys(s));
    },
  ],
  [
    "discover",
    async (p) => {
      await seed(p);
      await p.goto(B + "/discover");
      await p.getByPlaceholder(/Recipes, ingr/).fill("chicken curry");
      await p.waitForTimeout(600);
      await p.screenshot({ path: `${out}/disc-search.png` });
      await p
        .getByRole("button", { name: /filters?/i })
        .first()
        .click();
      await p.waitForTimeout(500);
      await p.screenshot({ path: `${out}/disc-filter.png` });
      await btn(p, /^Show /).click();
      await p.waitForTimeout(400);
      await p.getByRole("button", { name: /curry/i }).first().click();
      await p.waitForURL(/library/);
      await p.waitForTimeout(700);
      await p.goBack();
      await p.waitForURL(/discover/);
      if (
        (await p.getByPlaceholder(/Recipes, ingr/).inputValue()) !==
        "chicken curry"
      )
        throw Error("search lost");
    },
  ],
  [
    "save-recipe",
    async (p) => {
      await seed(p);
      await p.goto(B + "/library/52804");
      await p.getByRole("button", { name: /^Save/ }).first().click();
      await p.waitForTimeout(300);
      if ((await st(p)).saved[0] !== "52804") throw Error("save");
    },
  ],
  [
    "share",
    async (p, cx) => {
      await cx.grantPermissions(["clipboard-read", "clipboard-write"]);
      await seed(p);
      await p.goto(B + "/library/52804");
      await p.getByRole("button", { name: /Share/ }).first().click();
      await p.getByRole("button", { name: "Link copied" }).waitFor();
      const c = await p.evaluate(() => navigator.clipboard.readText());
      if (!/library\/52804/.test(c)) throw Error(c);
    },
  ],
  [
    "settings",
    async (p) => {
      await seed(p);
      await p.goto(B + "/settings");
      await p.getByText("Dark", { exact: true }).click();
      await p.waitForTimeout(400);
      if (
        (await p.evaluate(() => document.documentElement.dataset.theme)) !==
        "dark"
      )
        throw Error("theme attr");
      await p.getByRole("button", { name: "Choose language" }).last().click();
      await p.waitForTimeout(500);
      await p.screenshot({ path: `${out}/lang.png` });
      await p
        .getByRole("button", { name: "Deutsch" })
        .or(p.getByRole("radio", { name: "Deutsch" }))
        .first()
        .click();
      await p.getByText("Einstellungen").first().waitFor();
      await p.reload();
      await p.getByText("Einstellungen").first().waitFor();
    },
  ],
  [
    "auth-errors",
    async (p) => {
      await seed(p);
      await p.goto(B + "/auth");
      await p.getByPlaceholder("Username or email").fill("nobody");
      await p.getByPlaceholder("Password").fill("wrongpass1");
      await btn(p, "Sign in").click();
      await p.waitForTimeout(2500);
      await p.screenshot({ path: `${out}/auth-err.png` });
    },
  ],
  [
    "claim",
    async (p) => {
      await seed(p);
      await p.goto(B + "/diamonds");
      await btn(p, "Claim").click();
      await p.waitForTimeout(900);
      if (!((await st(p)).diamonds > 0)) throw Error("none");
      await p.screenshot({ path: `${out}/claim.png` });
    },
  ],
  [
    "deep-link-new-user",
    async (p) => {
      await p.goto(B + "/library/52804");
      await p.getByText("Poutine").first().waitFor();
    },
  ],
  [
    "back-from-deep-link",
    async (p) => {
      await seed(p);
      await p.goto(B + "/library/52804");
      await p
        .getByRole("button", { name: /Back|Go back/ })
        .first()
        .click();
      await p.waitForTimeout(600);
      if (/library/.test(p.url())) throw Error("stuck");
    },
  ],
  [
    "allergy-de",
    async (p) => {
      await seed(p);
      await p.addInitScript(() =>
        localStorage.setItem(
          "cook-language",
          JSON.stringify({ state: { language: "de" }, version: 0 }),
        ),
      );
      await p.goto(B + "/settings");
      await p.getByPlaceholder("Allergien suchen").fill("Drachenfrucht");
      await btn(p, "Eigene Allergie hinzufügen").click();
      await p.getByText(/nicht auf unserer Liste/).waitFor();
      await p.goto(B + "/discover");
      await p.getByPlaceholder(/Rezepte, Zutaten/).fill("hähnchen");
      await p.waitForTimeout(700);
      await p.screenshot({ path: `${out}/de-search.png` });
      const n = await p
        .getByText(/^\d+ Rezepte$/)
        .first()
        .innerText();
      if (parseInt(n) < 30) throw Error(n);
    },
  ],
  [
    "guest-recipe",
    async (p) => {
      await p.goto(B + "/recipe/sunshine-pasta");
      await p.getByText("A little sunshine pasta").first().waitFor();
      await p.screenshot({ path: `${out}/guest.png` });
      await btn(p, /Get started/).click();
      await p.waitForURL(/onboarding/);
    },
  ],
];
const only = process.argv[2];
const q = jobs.filter((j) => !only || only.split(",").includes(j[0]));
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (q.length) await run(...q.shift());
  }),
);
await browser.close();
if (failed) process.exitCode = 1;
