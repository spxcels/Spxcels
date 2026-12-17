/// <reference types="jest" />

import type { ConfigService } from "@nestjs/config";

import { getTrustProxySetting } from "./trust-proxy.config";

function createConfig(
  values: Record<string, string | undefined>,
): ConfigService {
  return {
    get: jest.fn(
      (key: string) => values[key],
    ),
  } as unknown as ConfigService;
}

describe("getTrustProxySetting", () => {
  it("does not trust forwarding headers by default", () => {
    expect(
      getTrustProxySetting(createConfig({})),
    ).toBe(false);
  });

  it("uses exactly one hop for Render", () => {
    expect(
      getTrustProxySetting(
        createConfig({ RENDER: "true" }),
      ),
    ).toBe(1);
  });

  it("allows an explicit hop count", () => {
    expect(
      getTrustProxySetting(
        createConfig({
          TRUST_PROXY_HOPS: "2",
        }),
      ),
    ).toBe(2);
  });

  it("treats zero hops as disabled", () => {
    expect(
      getTrustProxySetting(
        createConfig({
          TRUST_PROXY_HOPS: "0",
          RENDER: "true",
        }),
      ),
    ).toBe(false);
  });

  it("rejects arbitrary or unsafe values", () => {
    for (const value of [
      "true",
      "-1",
      "1.5",
      "abc",
      "11",
    ]) {
      expect(() =>
        getTrustProxySetting(
          createConfig({
            TRUST_PROXY_HOPS: value,
          }),
        ),
      ).toThrow(/TRUST_PROXY_HOPS/);
    }
  });
});
