// Reverse image search - opens search in new tabs
export async function reverseSearchImage(imageUrl: string): Promise<void> {
  const searchUrls = [
    `https://lens.google.com/uploadbyurl?url=${encodeURIComponent(imageUrl)}`,
    `https://tineye.com/search/?url=${encodeURIComponent(imageUrl)}`,
  ];

  for (const url of searchUrls) {
    await chrome.tabs.create({ url, active: false });
  }
}
