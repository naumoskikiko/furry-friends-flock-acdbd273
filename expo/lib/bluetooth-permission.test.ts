import { describe, expect, it, mock } from "bun:test";

import { bluetoothPermission } from "./bluetooth-permission";

describe("Bluetooth permission is asked only after a tap", () => {
  it("does not ask during automatic reconnect after permission was revoked", async () => {
    const request = mock(async () => true);
    expect(await bluetoothPermission(async () => false, request, false)).toBe(false);
    expect(request).not.toHaveBeenCalled();
  });

  it("reconnects with an existing permission without asking again", async () => {
    const request = mock(async () => true);
    expect(await bluetoothPermission(async () => true, request, false)).toBe(true);
    expect(request).not.toHaveBeenCalled();
  });

  it("asks after Connect is tapped and respects a refusal", async () => {
    const request = mock(async () => false);
    expect(await bluetoothPermission(async () => false, request, true)).toBe(false);
    expect(request).toHaveBeenCalledTimes(1);
  });
});