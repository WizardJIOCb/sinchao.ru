import { test } from "node:test";
import assert from "node:assert/strict";
import {
  menuFilterSearch,
  menuResultsPath,
  readMenuFilters,
  matchesMenuSearch,
} from "../shared/menu-search";

test("Dish search tolerates pasted whitespace without changing matching words", () => {
  const text = "Фо Бо Суп с говядиной Рисовая лапша и свежая зелень";
  for (const query of [
    "фо бо",
    " Фо Бо ",
    "  ФО   БО  ",
    "фо\tбо",
    "фо\nбо",
    "фо\u00a0бо",
    "фо\u202fбо",
    "  суп   с говядиной ",
    " свежая   зелень ",
  ]) {
    assert.equal(matchesMenuSearch(text, query), true, JSON.stringify(query));
  }
  assert.equal(matchesMenuSearch("Комбо с Фо Бо", "  фо   бо "), true);
  assert.equal(matchesMenuSearch("Фо\u00a0Бо", "фо бо"), true);
  assert.equal(matchesMenuSearch(text, "том ям"), false);
  assert.equal(matchesMenuSearch(text, "фобо"), false);
});

test("Clearing a dish search or entering only whitespace shows all dishes", () => {
  for (const query of ["", " ", "   ", "\t\n\u00a0"]) {
    assert.equal(matchesMenuSearch("Фо Бо", query), true);
    assert.equal(matchesMenuSearch("Чай", query), true);
  }
});

test("Search links trim outer whitespace and omit whitespace-only queries", () => {
  const filters = { query: " \tФо Бо\u00a0 ", category: "soups" };
  const url = new URL(menuResultsPath(filters), "https://sinchao.ru");
  assert.equal(url.searchParams.get("q"), "Фо Бо");
  assert.deepEqual(readMenuFilters("?q=%20%D0%A4%D0%BE+%D0%91%D0%BE%20"), {
    query: "Фо Бо",
    category: "all",
  });
  assert.equal(menuResultsPath({ query: "  \t", category: "all" }), "/menu");
});

test("Shared search URLs round-trip Cyrillic, special characters and categories", () => {
  for (const query of ["Мык", "Фо Бо", "рис & чай + 50% #1?", ""]) {
    const filters = { query, category: "soups" };
    const url = new URL(menuResultsPath(filters), "https://food.xedoc.ru");
    assert.equal(url.pathname, "/menu");
    assert.deepEqual(readMenuFilters(url.search), filters);
  }
});

test("Clearing filters removes their parameters and sharing excludes unrelated state", () => {
  assert.equal(menuResultsPath({ query: "", category: "all" }), "/menu");
  assert.deepEqual(readMenuFilters(""), { query: "", category: "all" });
  assert.equal(
    menuFilterSearch(
      { query: "", category: "all" },
      "?q=old&category=soups&utm_source=qr",
    ),
    "?utm_source=qr",
  );
  const filters = readMenuFilters(
    "?q=tea&category=drinks&visit=private&token=private",
  );
  assert.equal(menuResultsPath(filters), "/menu?q=tea&category=drinks");
});
