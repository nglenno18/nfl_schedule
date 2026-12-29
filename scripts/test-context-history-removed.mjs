import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { journey } from "../js/season-context.js";

const source = name => readFileSync(new URL("../"+name, import.meta.url), "utf8");
assert.doesNotMatch(source("index.html"), /id="season-context"/);
assert.doesNotMatch(source("js/app.js"), /seasonContext\s*\(|#season-context/);
assert.match(source("js/app.js"), /brandLink\.href = "#"/);
assert.match(source("js/app.js"), /showPlayoffs\(\)/);
assert.equal(journey(1994, "GB"), "#view=history&year=1994&mode=franchise&entity=GB");
assert.equal(journey(1920, "", "example"), "#view=history&year=1920&mode=full&event=example");
console.log("Context History card absent; journey links and playoff render preserved.");
