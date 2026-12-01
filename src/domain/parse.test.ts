import { describe, expect, test } from 'vitest';
import { parseDecimal, parseEuroToCents } from './parse';

describe('parseDecimal', () => {
  test.each([
    ['7,5', 7.5],
    ['7.5', 7.5],
    [' 8 ', 8],
    ['', null],
    ['abc', null],
    ['-1', null],
  ])('parses %j as %j', (input, expected) => {
    expect(parseDecimal(input)).toBe(expected);
  });
});

describe('parseEuroToCents', () => {
  test.each([
    ['186,50', 18650],
    ['186.5', 18650],
    ['186,50 €', 18650],
    ['1.234,50', 123450],
    ['0', 0],
    ['x', null],
  ])('parses %j as %j cents', (input, expected) => {
    expect(parseEuroToCents(input)).toBe(expected);
  });
});
