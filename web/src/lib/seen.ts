/**
 * Which payments this person has already seen in Notifications, per account, on this device.
 * Stored as the highest block number they've looked at; anything newer is unread.
 */
const key = (userId: string) => `aevumpay.seen.${userId}`;

export function seenBlock(userId: string): number {
  if (typeof window === "undefined") return Infinity;
  try {
    const v = localStorage.getItem(key(userId));
    return v === null ? -1 : Number(v) || 0;
  } catch {
    return Infinity;
  }
}

export function markSeen(userId: string, block: number) {
  try {
    if (block > seenBlock(userId)) localStorage.setItem(key(userId), String(block));
  } catch {
    /* private mode: nothing to remember */
  }
}
