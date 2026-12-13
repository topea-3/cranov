import { expect, it } from "vitest";

it("loads the public module", async () => {
  const core = await import("../src/index.js");
  expect(core).toBeTypeOf("object");
});
