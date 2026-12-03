// Shows the acceptance tests reach the running site. Each change adds its own tests beside this file,
// with the criterion's id at the start of the test's name, such as "AC1 ...".
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { startSite } from "./site.mjs";

let site;
before(async () => {
  site = await startSite();
});
after(() => site?.stop());

test("Starter: the front page opens", async () => {
  const response = await fetch(site.address);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /<h1>/);
});

test("Starter: an unknown address shows the not-found page", async () => {
  const response = await fetch(`${site.address}/no-such-page`);
  assert.equal(response.status, 404);
  assert.match(await response.text(), /Page not found/);
});
