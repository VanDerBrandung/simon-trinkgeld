export type Person = { id: string; name: string };

export type Position = { id: string; name: string };

/** One person's line in a shift. `name` and `positionName` are snapshots taken when set. */
export type ShiftEntry = {
  personId: string;
  name: string;
  positionId: string | null;
  positionName: string | null;
  /** "HH:MM", 24h. */
  start: string;
  /** "HH:MM", 24h. May be earlier than `start` when the shift runs past midnight. */
  end: string;
};

export type Shift = {
  id: string;
  /** Calendar date the shift started on, YYYY-MM-DD. */
  date: string;
  defaultStart: string;
  defaultEnd: string;
  totalCents: number;
  entries: ShiftEntry[];
  /**
   * Display order of people for this shift (person ids, incl. people not working it).
   * Starts as the team order; missing on shifts saved before per-shift ordering existed.
   */
  personOrder?: string[];
  createdAt: string;
  updatedAt: string;
};

export type AppData = {
  version: 2;
  /** Array order is the display order. */
  team: Person[];
  /** Array order is the display order. */
  positions: Position[];
  shifts: Shift[];
};
