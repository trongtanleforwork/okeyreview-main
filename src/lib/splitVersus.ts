/** "Cursor AI vs GitHub Copilot: ..." → ["Cursor AI", "GitHub Copilot"]. */
export function splitVersus(title: string): [string, string] | null {
  const pair = title.match(/^(.+?)\s+vs\.?\s+(.+?):/i);
  if (!pair || pair[1].length > 18 || pair[2].length > 18) return null;
  return [pair[1], pair[2]];
}
