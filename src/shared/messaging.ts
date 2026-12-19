// Type-safe messaging utilities

export async function sendToTab<TRes = unknown>(
  tabId: number,
  message: unknown
): Promise<TRes> {
  return chrome.tabs.sendMessage(tabId, message);
}
