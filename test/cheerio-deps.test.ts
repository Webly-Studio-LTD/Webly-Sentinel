import { test } from "node:test";
import assert from "node:assert/strict";
import * as cheerio from "cheerio";

const html = `<html><head><title>T</title><meta name="description" content="d"></head>
<body><h1 class="a">Hello</h1><ul><li>1</li><li class="x">2</li><li>3</li></ul>
<a href="/p?x=1">link</a><p>one <b>two</b></p></body></html>`;

test("cheerio selectors work with the patched domutils chain", () => {
  const $ = cheerio.load(html);
  assert.equal($("h1.a").text(), "Hello");
  assert.equal($("li").length, 3);
  assert.equal($("li.x").text(), "2");
  assert.equal($("li:nth-child(3)").text(), "3");
  assert.equal($("li:not(.x)").length, 2);
  assert.equal($("meta[name=description]").attr("content"), "d");
  assert.equal($("ul > li").first().text(), "1");
  assert.equal($("p b").parent().children().length, 1);
  assert.equal($("a").attr("href"), "/p?x=1");
  assert.equal($("title").text(), "T");
  assert.ok($.html().includes("<h1"));
});

test("cheerio works in xml (htmlparser2) mode too", () => {
  const $ = cheerio.load("<div><span id='s'>hi</span></div>", { xml: true });
  assert.equal($("#s").text(), "hi");
  assert.equal($("div > span").length, 1);
});
