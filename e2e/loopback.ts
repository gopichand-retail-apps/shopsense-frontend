import { test as base } from "@playwright/test";

const loopbackHosts = new Set(["127.0.0.1", "localhost", "[::1]"]);

export const test = base.extend<{ loopbackOnly: void }>({
  loopbackOnly: [
    async ({ context }, use) => {
      await context.route(/^https?:/, (route) => {
        const { hostname } = new URL(route.request().url());
        return loopbackHosts.has(hostname) ? route.continue() : route.abort("blockedbyclient");
      });
      await use();
    },
    { auto: true },
  ],
});
