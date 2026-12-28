import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {sharedSeasons} from "../js/era.js";
const periods=JSON.parse(readFileSync("data/history/periods.json"));
assert.deepEqual(sharedSeasons(periods,"GB","akron"),[[1921,1926]]);
assert.deepEqual(sharedSeasons(periods,"GB","CHI"),[[1921,2026]]);
assert.deepEqual(sharedSeasons(periods,"akron","MIA"),[]);
assert.deepEqual(sharedSeasons([{id:"a",start:1920,end:1930},{id:"b",start:1921,end:1923},{id:"b",start:1924,end:1925}],"a","b"),[[1921,1922],[1924,1924]]);
