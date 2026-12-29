import { test } from "node:test";
import assert from "node:assert/strict";

import { createRateLimiter } from "./rate-limit";

test("blocks after the limit and frees up after the window", () => {
  const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });
  assert.equal(limiter.hit("k", 0).allowed, true);
  assert.equal(limiter.hit("k", 10).allowed, true);
  const blocked = limiter.hit("k", 20);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterMs, 980);
  assert.equal(limiter.hit("k", 1000).allowed, true);
});

test("reset clears the counter", () => {
  const limiter = createRateLimiter({ limit: 1, windowMs: 1000 });
  limiter.hit("k", 0);
  limiter.reset("k");
  assert.equal(limiter.hit("k", 1).allowed, true);
});
