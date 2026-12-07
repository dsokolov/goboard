import { MoveParser } from '../src/parser';
import { Instruction, StoneColor, StoneNone, Color, SinglePosition, IntervalPosition, ParseResult, MarkNone, MarkNumber, MarkLetter } from '../src/models';

describe('MoveParser', () => {
  let parser: MoveParser;

  beforeEach(() => {
    parser = new MoveParser();
  });

  describe('isApplicable', () => {
    it('should return true for move line', () => {
      expect(parser.isApplicable('B A1')).toBe(true);
      expect(parser.isApplicable('W A1')).toBe(true);
      expect(parser.isApplicable('b A1')).toBe(true);
      expect(parser.isApplicable('w A1')).toBe(true);
      expect(parser.isApplicable('B    A1')).toBe(true);
      expect(parser.isApplicable('B(1) A1')).toBe(true);
      expect(parser.isApplicable('W(2) A1')).toBe(true);
      expect(parser.isApplicable('b(1) A1')).toBe(true);
      expect(parser.isApplicable('w(2) A1')).toBe(true);
      expect(parser.isApplicable('B A1,A5')).toBe(true);
      expect(parser.isApplicable('B A1-A5')).toBe(true);
      expect(parser.isApplicable('B A1,A5-A9')).toBe(true);
      expect(parser.isApplicable('W A1')).toBe(true);
      expect(parser.isApplicable('W A1,A5')).toBe(true);
      expect(parser.isApplicable('W A1-A5')).toBe(true);
      expect(parser.isApplicable('W A1,A5-A9')).toBe(true);
      expect(parser.isApplicable('b A1')).toBe(true);
      expect(parser.isApplicable('b A1,A5')).toBe(true);
      expect(parser.isApplicable('b A1-A5')).toBe(true);
      expect(parser.isApplicable('(A) A1')).toBe(true);
      expect(parser.isApplicable('(B) A1')).toBe(true);
      expect(parser.isApplicable('B(A) A1')).toBe(true);
      expect(parser.isApplicable('W(B) A1')).toBe(true);
      expect(parser.isApplicable('b(a) A1')).toBe(true);
      expect(parser.isApplicable('w(b) A1')).toBe(true);
      expect(parser.isApplicable('(A) A1,A5')).toBe(true);
      expect(parser.isApplicable('(A) A1-A5')).toBe(true);
      expect(parser.isApplicable('B(A) A1,A5')).toBe(true);
      expect(parser.isApplicable('B(A) A1-A5')).toBe(true);
    });

    it('should return false for non-move line', () => {
      expect(parser.isApplicable('size 9x9')).toBe(false);
      expect(parser.isApplicable('viewport A1-H9')).toBe(false);
      expect(parser.isApplicable('coordinates on')).toBe(false);
    });
  });

  describe('parse - move handling', () => {
    it('should parse single black move B A1', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B A1', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkNone(), [new SinglePosition(0, 0)]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse single white move W I9', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('W I9', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.White), new MarkNone(), [new SinglePosition(8, 8)]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse comma-separated moves B A1,A5', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B A1,A5', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkNone(), [new SinglePosition(0, 0), new SinglePosition(0, 4)]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse dash-separated interval moves B A1-A5', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B A1-A5', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkNone(), [new IntervalPosition(new SinglePosition(0, 0), new SinglePosition(0, 4))]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse mixed single and interval moves B A1, A3-A5', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B A1, A3-A5', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkNone(), [new SinglePosition(0, 0), new IntervalPosition(new SinglePosition(0, 2), new SinglePosition(0, 4))]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse complex mixed moves B A1, A3-A5', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B A1, A3-A5', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkNone(), [new SinglePosition(0, 0), new IntervalPosition(new SinglePosition(0, 2), new SinglePosition(0, 4))]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse multiple separate moves', () => {
      const initialResult1 = ParseResult.create();
      const result1 = parser.parse('B A1, A3-A5', 1, initialResult1);

      const initialResult2 = new ParseResult(result1.instructions, result1.boardSize, result1.coordinateSides, result1.errors, result1.viewport, result1.showHoshi, result1.customHoshiPoints);
      const result2 = parser.parse('W A2', 2, initialResult2);

      const initialResult3 = new ParseResult(result2.instructions, result2.boardSize, result2.coordinateSides, result2.errors, result2.viewport, result2.showHoshi, result2.customHoshiPoints);
      const result3 = parser.parse('B C1-E3, F1-F9', 3, initialResult3);

      const initialResult4 = new ParseResult(result3.instructions, result3.boardSize, result3.coordinateSides, result3.errors, result3.viewport, result3.showHoshi, result3.customHoshiPoints);
      const result4 = parser.parse('W D1, D2, D3', 4, initialResult4);

      expect(result4.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkNone(), [new SinglePosition(0, 0), new IntervalPosition(new SinglePosition(0, 2), new SinglePosition(0, 4))]),
        new Instruction(new StoneColor(Color.White), new MarkNone(), [new SinglePosition(0, 1)]),
        new Instruction(new StoneColor(Color.Black), new MarkNone(), [new IntervalPosition(new SinglePosition(2, 0), new SinglePosition(4, 2)), new IntervalPosition(new SinglePosition(5, 0), new SinglePosition(5, 8))]),
        new Instruction(new StoneColor(Color.White), new MarkNone(), [new SinglePosition(3, 0), new SinglePosition(3, 1), new SinglePosition(3, 2)]),
      ]);
      expect(result4.errors.length).toBe(0);
    });

    it('should handle case insensitive color', () => {
      const initialResult1 = ParseResult.create();
      const result1 = parser.parse('b A1', 1, initialResult1);

      const initialResult2 = ParseResult.create();
      const result2 = parser.parse('w A1', 1, initialResult2);

      expect((result1.instructions[0] as Instruction).stone).toEqual(new StoneColor(Color.Black));
      expect((result2.instructions[0] as Instruction).stone).toEqual(new StoneColor(Color.White));
      expect(result1.errors.length).toBe(0);
      expect(result2.errors.length).toBe(0);
    });

    it('should handle whitespace variations', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B    A1', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkNone(), [new SinglePosition(0, 0)]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should return errors for invalid coordinates', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B XX99', 1, initialResult);

      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some(e => e.message.includes('Invalid coordinate'))).toBe(true);
    });

    it('should return errors for invalid interval format', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B A1-A2-A3', 1, initialResult);

      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some(e => e.message.includes('Invalid interval format'))).toBe(true);
    });
  });

  describe('parse - move handling with numbers', () => {
    it('should parse single black move with number B(1) D4', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B(1) D4', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkNumber(1), [new SinglePosition(3, 3)]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse single white move with number W(2) C3', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('W(2) C3', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.White), new MarkNumber(2), [new SinglePosition(2, 2)]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse multiple moves with numbers', () => {
      const initialResult1 = ParseResult.create();
      const result1 = parser.parse('B(1) D4', 1, initialResult1);

      const initialResult2 = new ParseResult(result1.instructions, result1.boardSize, result1.coordinateSides, result1.errors, result1.viewport, result1.showHoshi, result1.customHoshiPoints);
      const result2 = parser.parse('W(2) C3', 2, initialResult2);

      expect(result2.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkNumber(1), [new SinglePosition(3, 3)]),
        new Instruction(new StoneColor(Color.White), new MarkNumber(2), [new SinglePosition(2, 2)]),
      ]);
      expect(result2.errors.length).toBe(0);
    });

    it('should parse comma-separated moves with number B(1) A1,A5', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B(1) A1,A5', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkNumber(1), [new SinglePosition(0, 0), new SinglePosition(0, 4)]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse dash-separated interval moves with number B(1) A1-A5', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B(1) A1-A5', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkNumber(1), [new IntervalPosition(new SinglePosition(0, 0), new SinglePosition(0, 4))]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse mixed single and interval moves with number B(1) A1, A3-A5', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B(1) A1, A3-A5', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkNumber(1), [new SinglePosition(0, 0), new IntervalPosition(new SinglePosition(0, 2), new SinglePosition(0, 4))]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should handle case insensitive color with numbers', () => {
      const initialResult1 = ParseResult.create();
      const result1 = parser.parse('b(1) A1', 1, initialResult1);

      const initialResult2 = ParseResult.create();
      const result2 = parser.parse('w(2) A1', 1, initialResult2);

      expect((result1.instructions[0] as Instruction).stone).toEqual(new StoneColor(Color.Black));
      expect((result2.instructions[0] as Instruction).stone).toEqual(new StoneColor(Color.White));
      expect((result1.instructions[0] as Instruction).mark).toEqual(new MarkNumber(1));
      expect((result2.instructions[0] as Instruction).mark).toEqual(new MarkNumber(2));
      expect(result1.errors.length).toBe(0);
      expect(result2.errors.length).toBe(0);
    });

    it('should handle whitespace variations with numbers', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B(1)    A1', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkNumber(1), [new SinglePosition(0, 0)]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should handle numbers with different values', () => {
      const initialResult1 = ParseResult.create();
      const result1 = parser.parse('B(1) A1', 1, initialResult1);

      const initialResult2 = new ParseResult(result1.instructions, result1.boardSize, result1.coordinateSides, result1.errors, result1.viewport, result1.showHoshi, result1.customHoshiPoints);
      const result2 = parser.parse('W(10) A2', 2, initialResult2);

      const initialResult3 = new ParseResult(result2.instructions, result2.boardSize, result2.coordinateSides, result2.errors, result2.viewport, result2.showHoshi, result2.customHoshiPoints);
      const result3 = parser.parse('B(99) A3', 3, initialResult3);

      expect(result3.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkNumber(1), [new SinglePosition(0, 0)]),
        new Instruction(new StoneColor(Color.White), new MarkNumber(10), [new SinglePosition(0, 1)]),
        new Instruction(new StoneColor(Color.Black), new MarkNumber(99), [new SinglePosition(0, 2)]),
      ]);
      expect(result3.errors.length).toBe(0);
    });

    it('should handle mixed moves with and without numbers', () => {
      const initialResult1 = ParseResult.create();
      const result1 = parser.parse('B(1) A1', 1, initialResult1);

      const initialResult2 = new ParseResult(result1.instructions, result1.boardSize, result1.coordinateSides, result1.errors, result1.viewport, result1.showHoshi, result1.customHoshiPoints);
      const result2 = parser.parse('W A2', 2, initialResult2);

      const initialResult3 = new ParseResult(result2.instructions, result2.boardSize, result2.coordinateSides, result2.errors, result2.viewport, result2.showHoshi, result2.customHoshiPoints);
      const result3 = parser.parse('B(3) A3', 3, initialResult3);

      expect(result3.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkNumber(1), [new SinglePosition(0, 0)]),
        new Instruction(new StoneColor(Color.White), new MarkNone(), [new SinglePosition(0, 1)]),
        new Instruction(new StoneColor(Color.Black), new MarkNumber(3), [new SinglePosition(0, 2)]),
      ]);
      expect(result3.errors.length).toBe(0);
    });
  });

  describe('parse - move handling with letter marks', () => {
    it('should parse letter mark only (A) A1', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('(A) A1', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneNone(), new MarkLetter('A'), [new SinglePosition(0, 0)]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse letter mark with black stone B(A) A1', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B(A) A1', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkLetter('A'), [new SinglePosition(0, 0)]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse letter mark with white stone W(B) C3', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('W(B) C3', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.White), new MarkLetter('B'), [new SinglePosition(2, 2)]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse multiple letter marks', () => {
      const initialResult1 = ParseResult.create();
      const result1 = parser.parse('(A) C3', 1, initialResult1);

      const initialResult2 = new ParseResult(result1.instructions, result1.boardSize, result1.coordinateSides, result1.errors, result1.viewport, result1.showHoshi, result1.customHoshiPoints);
      const result2 = parser.parse('(B) C7', 2, initialResult2);

      const initialResult3 = new ParseResult(result2.instructions, result2.boardSize, result2.coordinateSides, result2.errors, result2.viewport, result2.showHoshi, result2.customHoshiPoints);
      const result3 = parser.parse('(C) D3', 3, initialResult3);

      expect(result3.instructions).toEqual([
        new Instruction(new StoneNone(), new MarkLetter('A'), [new SinglePosition(2, 2)]),
        new Instruction(new StoneNone(), new MarkLetter('B'), [new SinglePosition(2, 6)]),
        new Instruction(new StoneNone(), new MarkLetter('C'), [new SinglePosition(3, 2)]),
      ]);
      expect(result3.errors.length).toBe(0);
    });

    it('should parse letter mark with comma-separated coordinates (A) A1,A5', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('(A) A1,A5', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneNone(), new MarkLetter('A'), [new SinglePosition(0, 0), new SinglePosition(0, 4)]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse letter mark with dash-separated interval (A) A1-A5', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('(A) A1-A5', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneNone(), new MarkLetter('A'), [new IntervalPosition(new SinglePosition(0, 0), new SinglePosition(0, 4))]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse letter mark with mixed coordinates (A) A1, A3-A5', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('(A) A1, A3-A5', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneNone(), new MarkLetter('A'), [new SinglePosition(0, 0), new IntervalPosition(new SinglePosition(0, 2), new SinglePosition(0, 4))]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse color with letter mark B(A) A1,A5', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B(A) A1,A5', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkLetter('A'), [new SinglePosition(0, 0), new SinglePosition(0, 4)]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should parse color with letter mark and interval W(B) A1-A5', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('W(B) A1-A5', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneColor(Color.White), new MarkLetter('B'), [new IntervalPosition(new SinglePosition(0, 0), new SinglePosition(0, 4))]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should handle case insensitive letter marks', () => {
      const initialResult1 = ParseResult.create();
      const result1 = parser.parse('(a) A1', 1, initialResult1);

      const initialResult2 = ParseResult.create();
      const result2 = parser.parse('B(z) A1', 1, initialResult2);

      expect((result1.instructions[0] as Instruction).mark).toEqual(new MarkLetter('A'));
      expect((result2.instructions[0] as Instruction).mark).toEqual(new MarkLetter('Z'));
      expect(result1.errors.length).toBe(0);
      expect(result2.errors.length).toBe(0);
    });

    it('should handle whitespace variations with letter marks', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('(A)    A1', 1, initialResult);

      expect(result.instructions).toEqual([
        new Instruction(new StoneNone(), new MarkLetter('A'), [new SinglePosition(0, 0)]),
      ]);
      expect(result.errors.length).toBe(0);
    });

    it('should handle mixed moves with colors, numbers, and letter marks', () => {
      const initialResult1 = ParseResult.create();
      const result1 = parser.parse('B(1) D4', 1, initialResult1);

      const initialResult2 = new ParseResult(result1.instructions, result1.boardSize, result1.coordinateSides, result1.errors, result1.viewport, result1.showHoshi, result1.customHoshiPoints);
      const result2 = parser.parse('(A) C3', 2, initialResult2);

      const initialResult3 = new ParseResult(result2.instructions, result2.boardSize, result2.coordinateSides, result2.errors, result2.viewport, result2.showHoshi, result2.customHoshiPoints);
      const result3 = parser.parse('W(B) E5', 3, initialResult3);

      const initialResult4 = new ParseResult(result3.instructions, result3.boardSize, result3.coordinateSides, result3.errors, result3.viewport, result3.showHoshi, result3.customHoshiPoints);
      const result4 = parser.parse('B A1', 4, initialResult4);

      expect(result4.instructions).toEqual([
        new Instruction(new StoneColor(Color.Black), new MarkNumber(1), [new SinglePosition(3, 3)]),
        new Instruction(new StoneNone(), new MarkLetter('A'), [new SinglePosition(2, 2)]),
        new Instruction(new StoneColor(Color.White), new MarkLetter('B'), [new SinglePosition(4, 4)]),
        new Instruction(new StoneColor(Color.Black), new MarkNone(), [new SinglePosition(0, 0)]),
      ]);
      expect(result4.errors.length).toBe(0);
    });

    it('should handle letter marks with different letters', () => {
      const initialResult1 = ParseResult.create();
      const result1 = parser.parse('(A) A1', 1, initialResult1);

      const initialResult2 = new ParseResult(result1.instructions, result1.boardSize, result1.coordinateSides, result1.errors, result1.viewport, result1.showHoshi, result1.customHoshiPoints);
      const result2 = parser.parse('(Z) A2', 2, initialResult2);

      const initialResult3 = new ParseResult(result2.instructions, result2.boardSize, result2.coordinateSides, result2.errors, result2.viewport, result2.showHoshi, result2.customHoshiPoints);
      const result3 = parser.parse('B(M) A3', 3, initialResult3);

      expect(result3.instructions).toEqual([
        new Instruction(new StoneNone(), new MarkLetter('A'), [new SinglePosition(0, 0)]),
        new Instruction(new StoneNone(), new MarkLetter('Z'), [new SinglePosition(0, 1)]),
        new Instruction(new StoneColor(Color.Black), new MarkLetter('M'), [new SinglePosition(0, 2)]),
      ]);
      expect(result3.errors.length).toBe(0);
    });

    it('should reject multiple letters in mark format B(ABC) A1', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B(ABC) A1', 1, initialResult);

      expect(result.instructions.length).toBe(0);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some(e => e.message.includes('Invalid mark format'))).toBe(true);
    });

    it('should reject multiple letters in mark format (ABC) A1', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('(ABC) A1', 1, initialResult);

      expect(result.instructions.length).toBe(0);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some(e => e.message.includes('Invalid move format'))).toBe(true);
    });

    it('should reject mixed alphanumeric in mark format B(A1) A1', () => {
      const initialResult = ParseResult.create();
      const result = parser.parse('B(A1) A1', 1, initialResult);

      expect(result.instructions.length).toBe(0);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some(e => e.message.includes('Invalid mark format'))).toBe(true);
    });

    it('should accept single letter marks A-Z', () => {
      const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      for (const letter of letters) {
        const initialResult = ParseResult.create();
        const result = parser.parse(`(${letter}) A1`, 1, initialResult);
        
        expect(result.errors.length).toBe(0);
        expect(result.instructions.length).toBe(1);
        expect((result.instructions[0] as Instruction).mark).toEqual(new MarkLetter(letter.toUpperCase()));
      }
    });
  });
});

