export const users = [
  { id: "carlos", name: "Carlos W", initials: "CW", color: "coral" },
  { id: "jorge", name: "Jorge A", initials: "JA", color: "blue" },
  { id: "luis", name: "Luis M", initials: "LM", color: "green" },
] as const;

export type UserId = (typeof users)[number]["id"];
export type Item = { id: number; text: string; done: boolean; completedAt?: string };
export type Lists = Record<UserId, Item[]>;
export type HouseState = { lists: Lists; occupiedBy: UserId | null };

/** The only changes the browser can ask for. */
export type Action =
  | { type: "add"; list: UserId; text: string }
  | { type: "check"; list: UserId; id: number; done: boolean }
  | { type: "house"; busy: boolean };

export const isUserId = (value: unknown): value is UserId => users.some((user) => user.id === value);

/** The result of one change. Shared by the server and the browser, so the screen can update instantly. */
export function applyAction(state: HouseState, action: Action, userId: UserId): HouseState {
  if (action.type === "house") {
    if (action.busy) return { ...state, occupiedBy: userId };
    return { ...state, occupiedBy: state.occupiedBy === userId ? null : state.occupiedBy };
  }
  const items = state.lists[action.list];
  const next =
    action.type === "add"
      ? [...items, { id: Math.max(0, ...Object.values(state.lists).flat().map((item) => item.id)) + 1, text: action.text, done: false }]
      : items.map((item) =>
          item.id === action.id
            ? { ...item, done: action.done, completedAt: action.done ? new Date().toISOString() : undefined }
            : item,
        );
  return { ...state, lists: { ...state.lists, [action.list]: next } };
}
