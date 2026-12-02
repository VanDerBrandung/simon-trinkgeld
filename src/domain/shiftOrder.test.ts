import { describe, expect, test } from 'vitest';
import { addPerson, createShift, moveShiftEntry, moveShiftPerson, moveTeamMember, removePerson, setAttendance, shiftPeople, emptyData } from './actions';
import type { AppData } from './types';

function team(...names: string[]): AppData {
  return names.reduce((d, n) => addPerson(d, n), emptyData());
}
const ids = (d: AppData) => d.team.map((p) => p.id);
const entryNames = (d: AppData, shiftId: string) => d.shifts.find((s) => s.id === shiftId)!.entries.map((e) => e.name);
const rowNames = (d: AppData, shiftId: string) => shiftPeople(d, d.shifts.find((s) => s.id === shiftId)!).map((p) => p.name);

describe('per-shift person order', () => {
  test('a new shift starts in team order', () => {
    const base = team('Luis', 'Simon', 'Annabelle');
    const { data, shiftId } = createShift(base, '2026-12-01', ids(base));
    expect(rowNames(data, shiftId)).toEqual(['Luis', 'Simon', 'Annabelle']);
    expect(entryNames(data, shiftId)).toEqual(['Luis', 'Simon', 'Annabelle']);
  });

  test('moving a person in the shift list reorders the entries and leaves the team order alone', () => {
    const base = team('Luis', 'Simon', 'Annabelle');
    let { data, shiftId } = createShift(base, '2026-12-01', ids(base));
    data = moveShiftPerson(data, shiftId, 2, 0);
    expect(rowNames(data, shiftId)).toEqual(['Annabelle', 'Luis', 'Simon']);
    expect(entryNames(data, shiftId)).toEqual(['Annabelle', 'Luis', 'Simon']);
    expect(data.team.map((p) => p.name)).toEqual(['Luis', 'Simon', 'Annabelle']);
  });

  test('the shift order also covers people who are not working and is kept when ticking them later', () => {
    const base = team('Luis', 'Simon', 'Annabelle');
    const [luis, , anna] = ids(base);
    let { data, shiftId } = createShift(base, '2026-12-01', [luis, anna]);
    data = moveShiftPerson(data, shiftId, 1, 0); // Simon (not working) to the top
    expect(rowNames(data, shiftId)).toEqual(['Simon', 'Luis', 'Annabelle']);
    expect(entryNames(data, shiftId)).toEqual(['Luis', 'Annabelle']);
    data = setAttendance(data, shiftId, [luis, anna, ids(base)[1]]);
    expect(entryNames(data, shiftId)).toEqual(['Simon', 'Luis', 'Annabelle']);
  });

  test('moving an entry in the overview reorders only the working people', () => {
    const base = team('Luis', 'Simon', 'Annabelle', 'Kai');
    const [luis, , anna, kai] = ids(base);
    let { data, shiftId } = createShift(base, '2026-12-01', [luis, anna, kai]);
    data = moveShiftEntry(data, shiftId, 2, 0); // Kai first among the working
    expect(entryNames(data, shiftId)).toEqual(['Kai', 'Luis', 'Annabelle']);
    expect(rowNames(data, shiftId)).toEqual(['Kai', 'Simon', 'Luis', 'Annabelle']);
  });

  test('changing the team order later does not change an existing shift, but new shifts follow it', () => {
    const base = team('Luis', 'Simon');
    let { data, shiftId } = createShift(base, '2026-12-01', ids(base));
    data = moveTeamMember(data, 0, 1);
    expect(entryNames(data, shiftId)).toEqual(['Luis', 'Simon']);
    const next = createShift(data, '2026-12-02', ids(data));
    expect(entryNames(next.data, next.shiftId)).toEqual(['Simon', 'Luis']);
  });

  test('people added to the team after the shift was created appear at the end', () => {
    const base = team('Luis', 'Simon');
    let { data, shiftId } = createShift(base, '2026-12-01', ids(base));
    data = moveShiftPerson(data, shiftId, 1, 0);
    data = addPerson(data, 'Mara');
    expect(rowNames(data, shiftId)).toEqual(['Simon', 'Luis', 'Mara']);
  });

  test('former team members who worked the shift keep their place', () => {
    const base = team('Luis', 'Simon', 'Annabelle');
    let { data, shiftId } = createShift(base, '2026-12-01', ids(base));
    data = moveShiftPerson(data, shiftId, 0, 2);
    data = removePerson(data, ids(base)[0]);
    expect(rowNames(data, shiftId)).toEqual(['Simon', 'Annabelle', 'Luis']);
    expect(entryNames(data, shiftId)).toEqual(['Simon', 'Annabelle', 'Luis']);
  });

  test('shifts stored before this feature (no saved order) fall back to the team order', () => {
    const base = team('Luis', 'Simon');
    const { data, shiftId } = createShift(base, '2026-12-01', ids(base));
    const legacy: AppData = { ...data, shifts: data.shifts.map(({ personOrder: _drop, ...s }) => s) };
    expect(rowNames(legacy, shiftId)).toEqual(['Luis', 'Simon']);
    const moved = moveShiftPerson(legacy, shiftId, 1, 0);
    expect(entryNames(moved, shiftId)).toEqual(['Simon', 'Luis']);
  });
});
