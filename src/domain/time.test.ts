import { describe, expect, test } from 'vitest';
import { durationMinutes, formatMinutesAsHours, needsCheck, parseTime } from './time';

describe('parseTime', () => {
  test('parses HH:MM to minutes', () => {
    expect(parseTime('06:00')).toBe(360);
    expect(parseTime('00:00')).toBe(0);
    expect(parseTime('23:59')).toBe(1439);
  });
  test('returns null for invalid or empty input', () => {
    expect(parseTime('')).toBeNull();
    expect(parseTime('25:00')).toBeNull();
    expect(parseTime('7:5')).toBeNull();
  });
});

describe('durationMinutes', () => {
  test('handles shifts crossing midnight', () => {
    expect(durationMinutes('22:00', '06:00')).toBe(480);
    expect(durationMinutes('22:00', '05:45')).toBe(465);
  });
  test('handles same-day shifts', () => {
    expect(durationMinutes('18:30', '23:15')).toBe(285);
  });
  test('equal start and end is zero and needs a check', () => {
    expect(durationMinutes('22:00', '22:00')).toBe(0);
    expect(needsCheck('22:00', '22:00')).toBe(true);
    expect(needsCheck('22:00', '06:00')).toBe(false);
  });
  test('invalid times yield zero and need a check', () => {
    expect(durationMinutes('', '06:00')).toBe(0);
    expect(needsCheck('', '06:00')).toBe(true);
  });
});

describe('formatMinutesAsHours', () => {
  test('formats with German decimal comma', () => {
    expect(formatMinutesAsHours(465)).toBe('7,75');
    expect(formatMinutesAsHours(480)).toBe('8');
    expect(formatMinutesAsHours(450)).toBe('7,5');
  });
});
