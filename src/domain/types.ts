export type Person = { id: string; name: string };

/** One person's line in a shift. `name` is a snapshot taken when the person was added. */
export type ShiftEntry = { personId: string; name: string; hours: number };

export type Shift = {
  id: string;
  /** Calendar date, YYYY-MM-DD. */
  date: string;
  totalCents: number;
  entries: ShiftEntry[];
  createdAt: string;
  updatedAt: string;
};

export type AppData = {
  version: 1;
  /** Array order is the display order. */
  team: Person[];
  shifts: Shift[];
};
