/** Automatic reconnect only checks permissions; asking is reserved for an explicit tap. */
export async function bluetoothPermission(
  check: () => Promise<boolean>,
  request: () => Promise<boolean>,
  afterTap: boolean,
): Promise<boolean> {
  if (await check()) return true;
  return afterTap ? request() : false;
}