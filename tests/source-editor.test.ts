import { cyclePointInLines, editSection, locateBlock, nextContent, nextLetter, nextNumber, NO_MARK, PointMark, PointState, readPoint, setMarkInLines } from '../src/sourceEditor';
import { Parser } from '../src/parser';
import { Mapper } from '../src/mapper';
import { Board, MarkShape, PointContent } from '../src/models';
import { parseCoordinate } from '../src/utils';

/** Clicks on a point given as a board coordinate, e.g. "D4" */
function click(lines: string[], coordinate: string, reverse: boolean = false): string[] {
  const point = parseCoordinate(coordinate)!;
  return cyclePointInLines(lines, point.x, point.y, reverse);
}

describe('nextContent', () => {
  it('cycles empty → black → white → empty', () => {
    expect(nextContent(PointContent.Empty)).toBe(PointContent.Black);
    expect(nextContent(PointContent.Black)).toBe(PointContent.White);
    expect(nextContent(PointContent.White)).toBe(PointContent.Empty);
  });

  it('cycles empty → white → black → empty in reverse', () => {
    expect(nextContent(PointContent.Empty, true)).toBe(PointContent.White);
    expect(nextContent(PointContent.White, true)).toBe(PointContent.Black);
    expect(nextContent(PointContent.Black, true)).toBe(PointContent.Empty);
  });

  it('a reversed step undoes a forward step and vice versa', () => {
    for (const content of [PointContent.Empty, PointContent.Black, PointContent.White]) {
      expect(nextContent(nextContent(content), true)).toBe(content);
      expect(nextContent(nextContent(content, true))).toBe(content);
    }
  });
});

describe('cyclePointInLines', () => {
  describe('single stones', () => {
    it('places a black stone on an empty board', () => {
      expect(click([], 'D4')).toEqual(['B D4']);
    });

    it('adds the first stone after the settings lines', () => {
      expect(click(['size 9x9', 'coordinates off'], 'C3')).toEqual(['size 9x9', 'coordinates off', 'B C3']);
    });

    it('turns a black stone into a white one in place', () => {
      expect(click(['size 9x9', 'B D4', 'hoshi off'], 'D4')).toEqual(['size 9x9', 'W D4', 'hoshi off']);
    });

    it('removes a white stone', () => {
      expect(click(['size 9x9', 'W D4'], 'D4')).toEqual(['size 9x9']);
    });

    it('walks the cycle backwards with reverse', () => {
      expect(click([], 'D4', true)).toEqual(['W D4']);
      expect(click(['W D4'], 'D4', true)).toEqual(['B D4']);
      expect(click(['B D4'], 'D4', true)).toEqual([]);
    });

    it('a click followed by a reversed click leaves the board empty', () => {
      expect(click(click([], 'D4'), 'D4', true)).toEqual([]);
    });

    it('skips the letter I in coordinates', () => {
      expect(cyclePointInLines([], 8, 0)).toEqual(['B J1']);
    });
  });

  describe('lists of coordinates', () => {
    it('appends to the last line of the same kind', () => {
      expect(click(['B D4', 'W E5', 'B F6'], 'G7')).toEqual(['B D4', 'W E5', 'B F6, G7']);
    });

    it('moves a coordinate from one line to another', () => {
      expect(click(['B D4, E5, F6', 'W A1'], 'E5')).toEqual(['B D4, F6', 'W A1, E5']);
    });

    it('creates a line for the other colour after the last instruction', () => {
      expect(click(['B D4, E5', 'hoshi off'], 'E5')).toEqual(['B D4', 'W E5', 'hoshi off']);
    });

    it('keeps the indentation of the line it adds to and writes the rest uniformly', () => {
      expect(click(['  b   C3,c9 , e3-e1'], 'D4')).toEqual(['  B C3, C9, E1-E3, D4']);
    });

    it('leaves all other lines exactly as they were', () => {
      const lines = ['coordinates left, bottom', 'viewport A1-M11', '', '  w   a2-a3 ,G9', 'hoshi off'];
      const result = click(lines, 'D4');
      expect(result).toEqual(['coordinates left, bottom', 'viewport A1-M11', '', '  w   a2-a3 ,G9', '  B D4', 'hoshi off']);
    });
  });

  describe('intervals', () => {
    it('splits a vertical interval around the clicked point', () => {
      const lines = ['coordinates left, bottom', 'viewport A1-M11', 'B C3-C5, C9', 'W A2-A3, G9'];
      expect(click(lines, 'C4')).toEqual([
        'coordinates left, bottom',
        'viewport A1-M11',
        'B C3, C5, C9',
        'W A2-A3, G9, C4',
      ]);
    });

    it('splits a horizontal interval around the clicked point', () => {
      expect(click(['B A1-E1'], 'C1')).toEqual(['B A1-B1, D1-E1', 'W C1']);
    });

    it('shortens an interval when its end is clicked', () => {
      expect(click(['B A1-A3'], 'A1')).toEqual(['B A2-A3', 'W A1']);
      expect(click(['B A1-A3'], 'A3')).toEqual(['B A1-A2', 'W A3']);
    });

    it('cuts a point out of an area', () => {
      expect(click(['B A1-C3'], 'B2', true)).toEqual(['B A1-C1, A2, C2, A3-C3']);
    });

    it('handles intervals written from the far corner', () => {
      expect(click(['B C3-A1'], 'B2', true)).toEqual(['B A1-C1, A2, C2, A3-C3']);
    });

    it('removes the point from instructions hidden under a later one', () => {
      expect(click(['B A1-A5', 'W A3'], 'A3')).toEqual(['B A1-A2, A4-A5']);
    });
  });

  describe('marks', () => {
    it('keeps a number mark while the stone changes colour', () => {
      expect(click(['B(1) D4'], 'D4')).toEqual(['W(1) D4']);
    });

    it('drops a number mark when the stone is removed', () => {
      expect(click(['W(1) D4'], 'D4')).toEqual([]);
    });

    it('keeps a letter mark through the whole cycle', () => {
      expect(click(['B(A) D4'], 'D4')).toEqual(['W(A) D4']);
      expect(click(['W(A) D4'], 'D4')).toEqual(['(A) D4']);
      expect(click(['(A) D4'], 'D4')).toEqual(['B(A) D4']);
    });

    it('does not add plain stones to a line with a mark', () => {
      expect(click(['B(1) D4'], 'E5')).toEqual(['B(1) D4', 'B E5']);
    });

    it('matches marks regardless of case', () => {
      expect(click(['w(a) D4', 'B(A) E5'], 'E5')).toEqual(['W(A) D4, E5']);
    });
  });
});

describe('cyclePointInLines with shapes', () => {
  it('leaves the shape line alone while the stone changes', () => {
    expect(click(['triangle D4'], 'D4')).toEqual(['B D4', 'triangle D4']);
    expect(click(['B D4', 'triangle D4'], 'D4')).toEqual(['W D4', 'triangle D4']);
    expect(click(['W D4', 'triangle D4'], 'D4')).toEqual(['triangle D4']);
  });

  it('puts new stones before the shapes', () => {
    expect(click(['size 9x9', 'cross A1', 'hoshi off'], 'D4')).toEqual(['size 9x9', 'B D4', 'cross A1', 'hoshi off']);
    expect(click(['size 9x9', 'B C3', 'cross A1'], 'D4', true)).toEqual(['size 9x9', 'B C3', 'W D4', 'cross A1']);
  });

  it('does not treat shape lines as stones', () => {
    expect(click(['B C3', 'circle C3-E3'], 'D3')).toEqual(['B C3, D3', 'circle C3-E3']);
  });
});

describe('readPoint', () => {
  const at = (lines: string[], coordinate: string): PointState => {
    const point = parseCoordinate(coordinate)!;
    return readPoint(lines, point.x, point.y);
  };

  it('reads an empty point', () => {
    expect(at(['B C3'], 'D4')).toEqual({ content: PointContent.Empty, mark: { kind: 'none' } });
  });

  it('reads stones with and without marks', () => {
    expect(at(['B D4'], 'D4')).toEqual({ content: PointContent.Black, mark: { kind: 'none' } });
    expect(at(['w(a) D4'], 'D4')).toEqual({ content: PointContent.White, mark: { kind: 'text', text: 'A' } });
    expect(at(['B(007) D4'], 'D4')).toEqual({ content: PointContent.Black, mark: { kind: 'text', text: '7' } });
    expect(at(['(C) D4'], 'D4')).toEqual({ content: PointContent.Empty, mark: { kind: 'text', text: 'C' } });
  });

  it('reads shapes on stones and on empty points', () => {
    expect(at(['Cross D4'], 'D4')).toEqual({ content: PointContent.Empty, mark: { kind: 'shape', shape: 'cross' } });
    expect(at(['W A1-J9', 'square D4'], 'D4')).toEqual({ content: PointContent.White, mark: { kind: 'shape', shape: 'square' } });
  });

  it('follows the order of the instructions', () => {
    expect(at(['B(1) D4', 'square D4'], 'D4').mark).toEqual({ kind: 'shape', shape: 'square' });
    expect(at(['square D4', 'B(1) D4'], 'D4').mark).toEqual({ kind: 'text', text: '1' });
    expect(at(['square D4', 'B D4'], 'D4').mark).toEqual({ kind: 'shape', shape: 'square' });
    expect(at(['B(1) D4', 'W D4'], 'D4').mark).toEqual({ kind: 'none' });
    expect(at(['circle D4', 'triangle D4'], 'D4').mark).toEqual({ kind: 'shape', shape: 'triangle' });
  });
});

describe('setMarkInLines', () => {
  const mark = (lines: string[], coordinate: string, value: PointMark): string[] => {
    const point = parseCoordinate(coordinate)!;
    return setMarkInLines(lines, point.x, point.y, value);
  };
  const shape = (name: MarkShape): PointMark => ({ kind: 'shape', shape: name });
  const text = (value: string): PointMark => ({ kind: 'text', text: value });

  describe('shapes', () => {
    it('adds a shape line after the last instruction', () => {
      expect(mark(['size 9x9', 'B D4', 'hoshi off'], 'D4', shape('triangle'))).toEqual(['size 9x9', 'B D4', 'triangle D4', 'hoshi off']);
    });

    it('adds a shape to an empty diagram', () => {
      expect(mark([], 'D4', shape('cross'))).toEqual(['cross D4']);
    });

    it('marks an empty point', () => {
      expect(mark(['size 9x9'], 'D4', shape('circle'))).toEqual(['size 9x9', 'circle D4']);
    });

    it('appends to the line of the same shape', () => {
      expect(mark(['B D4, E5', 'Triangle  D4', 'square A1'], 'E5', shape('triangle'))).toEqual(['B D4, E5', 'triangle D4, E5', 'square A1']);
    });

    it('replaces one shape with another in place', () => {
      expect(mark(['B D4', 'triangle D4', 'hoshi off'], 'D4', shape('square'))).toEqual(['B D4', 'square D4', 'hoshi off']);
    });

    it('moves the point between shape lines', () => {
      expect(mark(['triangle D4, E5', 'square A1'], 'E5', shape('square'))).toEqual(['triangle D4', 'square A1, E5']);
    });

    it('splits an interval of shapes around the point', () => {
      expect(mark(['circle A1-E1'], 'C1', shape('cross'))).toEqual(['circle A1-B1, D1-E1', 'cross C1']);
    });

    it('changes nothing when the shape is already there', () => {
      const lines = ['B D4', 'triangle D4'];
      expect(mark(lines, 'D4', shape('triangle'))).toEqual(lines);
    });

    it('replaces a number or letter with the shape', () => {
      expect(mark(['B(1) D4'], 'D4', shape('triangle'))).toEqual(['B D4', 'triangle D4']);
      expect(mark(['(A) D4'], 'D4', shape('triangle'))).toEqual(['triangle D4']);
      expect(mark(['B C3', 'W(B) D4, E5'], 'D4', shape('square'))).toEqual(['B C3', 'W(B) E5', 'W D4', 'square D4']);
    });

    it('writes the shape below a number or letter that would replace it', () => {
      // The stone has overridden the letter, but the letter still takes away a shape written above it
      expect(mark(['cross A1', '(C) D4', 'W D4'], 'D4', shape('cross'))).toEqual(['cross A1', '(C) D4', 'W D4', 'cross D4']);
      expect(mark(['triangle D4', 'B(1) D4', 'B D4'], 'D4', shape('triangle'))).toEqual(['B(1) D4', 'B D4', 'triangle D4']);
    });
  });

  describe('letters and numbers', () => {
    it('puts a letter on an empty point', () => {
      expect(mark(['size 9x9', 'B C3'], 'D4', text('A'))).toEqual(['size 9x9', 'B C3', '(A) D4']);
    });

    it('puts a letter or a number on a stone', () => {
      expect(mark(['B D4'], 'D4', text('A'))).toEqual(['B(A) D4']);
      expect(mark(['W C3, D4'], 'D4', text('1'))).toEqual(['W C3', 'W(1) D4']);
    });

    it('replaces a shape with the letter', () => {
      expect(mark(['B D4', 'triangle D4, E5'], 'D4', text('A'))).toEqual(['B(A) D4', 'triangle E5']);
      expect(mark(['cross D4'], 'D4', text('B'))).toEqual(['(B) D4']);
    });

    it('replaces one mark with another', () => {
      expect(mark(['B(1) D4'], 'D4', text('2'))).toEqual(['B(2) D4']);
      expect(mark(['(A) D4'], 'D4', text('B'))).toEqual(['(B) D4']);
    });

    it('has no numbers on empty points', () => {
      expect(mark(['size 9x9'], 'D4', text('1'))).toEqual(['size 9x9']);
    });
  });

  describe('removing', () => {
    it('removes a shape', () => {
      expect(mark(['B D4', 'triangle D4'], 'D4', NO_MARK)).toEqual(['B D4']);
      expect(mark(['triangle D4, E5'], 'E5', NO_MARK)).toEqual(['triangle D4']);
    });

    it('removes a number or letter but keeps the stone', () => {
      expect(mark(['B(1) D4'], 'D4', NO_MARK)).toEqual(['B D4']);
      expect(mark(['B C3', 'W(A) D4'], 'D4', NO_MARK)).toEqual(['B C3', 'W D4']);
    });

    it('removes a letter from an empty point', () => {
      expect(mark(['size 9x9', '(A) D4'], 'D4', NO_MARK)).toEqual(['size 9x9']);
    });

    it('removes a shape that a later mark hides', () => {
      expect(mark(['triangle D4', 'B(1) D4'], 'D4', NO_MARK)).toEqual(['B D4']);
    });

    it('changes nothing on a point without a mark', () => {
      expect(mark(['B D4'], 'D4', NO_MARK)).toEqual(['B D4']);
      expect(mark(['B D4'], 'E5', NO_MARK)).toEqual(['B D4']);
    });
  });
});

describe('nextLetter and nextNumber', () => {
  it('start with A and 1', () => {
    expect(nextLetter(['size 9x9', 'B D4'])).toBe('A');
    expect(nextNumber(['size 9x9', 'B D4'])).toBe(1);
  });

  it('take the first free letter', () => {
    expect(nextLetter(['(A) D4', 'B(b) E5', 'W(D) F6'])).toBe('C');
  });

  it('return null when the alphabet is used up', () => {
    const lines = Array.from({ length: 26 }, (_, index) => `(${String.fromCharCode(65 + index)}) A1`);
    expect(nextLetter(lines)).toBeNull();
  });

  it('continue after the highest number', () => {
    expect(nextNumber(['B(1) D4', 'W(2) E5', 'B(7) F6', 'W(A) G7'])).toBe(8);
  });
});

describe('setMarkInLines against the parser and mapper', () => {
  const parser = new Parser();
  const mapper = new Mapper();

  const toBoard = (lines: string[]): Board => {
    const parseResult = parser.parse(lines.join('\n'));
    expect(parseResult.errors).toEqual([]);
    return mapper.map(parseResult);
  };

  const lines = [
    'size 9x9',
    'B A1-J9',
    'triangle C3-G7',
    'W C3-G7',
    'B(1) E5',
    '(A) D4',
    'W(B) F6, A1',
    'square A1-B2, F6',
    'B(12) H8-J9',
    'cross J9',
    'circle D4',
    'W(C) D4',
  ];

  const marks: PointMark[] = [
    NO_MARK,
    { kind: 'shape', shape: 'triangle' },
    { kind: 'shape', shape: 'cross' },
    { kind: 'text', text: 'Z' },
    { kind: 'text', text: '99' },
  ];

  it('agrees with the mapper about what is on each point', () => {
    const board = toBoard(lines);
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        const point = board.points[y][x];
        const expected: PointMark = point.shape
          ? { kind: 'shape', shape: point.shape }
          : point.mark !== null ? { kind: 'text', text: point.mark } : NO_MARK;
        expect(readPoint(lines, x, y)).toEqual({ content: point.content, mark: expected });
      }
    }
  });

  it('changes only the mark of the chosen point', () => {
    const before = toBoard(lines);
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        for (const mark of marks) {
          const after = toBoard(setMarkInLines(lines, x, y, mark));
          for (let row = 0; row < 9; row++) {
            for (let col = 0; col < 9; col++) {
              if (row !== y || col !== x) {
                expect(after.points[row][col]).toEqual(before.points[row][col]);
              }
            }
          }
          const point = after.points[y][x];
          expect(point.content).toBe(before.points[y][x].content);
          // There are no numbers on empty points
          const numberOnEmpty = mark.kind === 'text' && /^\d+$/.test(mark.text) && point.content === PointContent.Empty;
          expect(point.shape).toBe(mark.kind === 'shape' ? mark.shape : null);
          expect(point.mark).toBe(mark.kind === 'text' && !numberOnEmpty ? mark.text : null);
        }
      }
    }
  });

  it('keeps the mark of the point through the click cycle', () => {
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        const marked = setMarkInLines(lines, x, y, { kind: 'shape', shape: 'square' });
        let current = marked;
        for (let step = 0; step < 3; step++) {
          current = cyclePointInLines(current, x, y);
          expect(toBoard(current).points[y][x].shape).toBe('square');
        }
        expect(toBoard(current).points).toEqual(toBoard(marked).points);
      }
    }
  });
});

describe('editSection', () => {
  it('reports an empty change when nothing differs', () => {
    const lines = ['```goboard', 'B D4', '```'];
    expect(editSection(lines, 'B D4', content => content)).toEqual({ from: 2, to: 2, insert: [] });
  });

  it('adds a shape line inside a callout', () => {
    const lines = ['> [!note]', '> ```goboard', '> B D4', '> ```'];
    const edit = editSection(lines, 'B D4', content => setMarkInLines(content, 3, 3, { kind: 'shape', shape: 'circle' }));
    expect(edit).toEqual({ from: 3, to: 3, insert: ['> circle D4'] });
  });
});

describe('cyclePointInLines against the parser and mapper', () => {
  const parser = new Parser();
  const mapper = new Mapper();

  const toBoard = (lines: string[]): Board => {
    const parseResult = parser.parse(lines.join('\n'));
    expect(parseResult.errors).toEqual([]);
    return mapper.map(parseResult);
  };

  const sources: string[][] = [
    ['size 9x9'],
    ['size 9x9', 'B C3-C5, C9', 'W A2-A3, G9'],
    ['size 9x9', 'B A1-J9', 'W C3-G7', 'B(1) E5', '(A) D4', 'W(B) F6, A1', 'B(12) H8-J9'],
  ];

  it.each(sources)('changes only the clicked point (%#)', (...lines: string[]) => {
    const before = toBoard(lines);
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        for (const reverse of [false, true]) {
          const after = toBoard(cyclePointInLines(lines, x, y, reverse));
          for (let row = 0; row < 9; row++) {
            for (let col = 0; col < 9; col++) {
              if (row === y && col === x) {
                expect(after.points[row][col].content).toBe(nextContent(before.points[row][col].content, reverse));
              } else {
                expect(after.points[row][col]).toEqual(before.points[row][col]);
              }
            }
          }
        }
      }
    }
  });

  it.each(sources)('returns to the same stones after a full cycle (%#)', (...lines: string[]) => {
    const before = toBoard(lines);
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        let current = lines;
        for (let step = 0; step < 3; step++) {
          current = cyclePointInLines(current, x, y);
        }
        const after = toBoard(current);
        expect(after.points.map(row => row.map(point => point.content)))
          .toEqual(before.points.map(row => row.map(point => point.content)));
      }
    }
  });

  it.each(sources)('a reversed click undoes a click (%#)', (...lines: string[]) => {
    const before = toBoard(lines);
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        // A number mark is lost when its stone is removed, so only compare where it survives
        if (before.points[y][x].content === PointContent.White && /^\d+$/.test(before.points[y][x].mark ?? '')) {
          continue;
        }
        const after = toBoard(cyclePointInLines(cyclePointInLines(lines, x, y), x, y, true));
        expect(after.points).toEqual(before.points);
      }
    }
  });
});

describe('locateBlock', () => {
  it('finds a block that is the whole section', () => {
    expect(locateBlock(['```goboard', 'size 9x9', 'B C3', '```'], 'size 9x9\nB C3')).toEqual({ start: 0, end: 3, prefix: '' });
  });

  it('finds an empty block', () => {
    expect(locateBlock(['```goboard', '```'], '')).toEqual({ start: 0, end: 1, prefix: '' });
  });

  it('finds a block inside a callout', () => {
    const lines = ['> [!note] Joseki', '> ```goboard', '> size 9x9', '> B C3', '> ```', '> Some text'];
    expect(locateBlock(lines, 'size 9x9\nB C3')).toEqual({ start: 1, end: 4, prefix: '> ' });
  });

  it('finds an indented block inside a list', () => {
    const lines = ['- item', '  ```goboard', '  B C3', '  ```'];
    expect(locateBlock(lines, 'B C3')).toEqual({ start: 1, end: 3, prefix: '  ' });
  });

  it('supports tilde fences and longer fences', () => {
    expect(locateBlock(['~~~goboard', 'B C3', '~~~'], 'B C3')).toEqual({ start: 0, end: 2, prefix: '' });
    expect(locateBlock(['````goboard', 'B C3', '````'], 'B C3')).toEqual({ start: 0, end: 2, prefix: '' });
  });

  it('picks the block with the matching source when a section holds several', () => {
    const lines = ['> ```goboard', '> B C3', '> ```', '>', '> ```goboard', '> W D4', '> ```'];
    expect(locateBlock(lines, 'W D4')).toEqual({ start: 4, end: 6, prefix: '> ' });
  });

  it('ignores differences in surrounding whitespace', () => {
    expect(locateBlock(['```goboard', '  B C3  ', '', '```'], 'B C3')).toEqual({ start: 0, end: 3, prefix: '' });
  });

  it('ignores other code blocks', () => {
    expect(locateBlock(['```js', 'B C3', '```'], 'B C3')).toBeNull();
  });

  it('returns null when the text no longer matches the rendered source', () => {
    expect(locateBlock(['```goboard', 'B C3, D4', '```'], 'B C3')).toBeNull();
  });
});

describe('editSection with a click', () => {
  const cyclePointInSection = (lines: string[], source: string, x: number, y: number, reverse: boolean = false) =>
    editSection(lines, source, content => cyclePointInLines(content, x, y, reverse));

  it('replaces only the changed line', () => {
    const lines = ['```goboard', 'size 9x9', 'B D4', 'hoshi off', '```'];
    expect(cyclePointInSection(lines, 'size 9x9\nB D4\nhoshi off', 4, 4)).toEqual({ from: 2, to: 3, insert: ['B D4, E5'] });
  });

  it('inserts a line into an empty block', () => {
    expect(cyclePointInSection(['```goboard', '```'], '', 3, 3)).toEqual({ from: 1, to: 1, insert: ['B D4'] });
  });

  it('inserts a new line without touching the others', () => {
    const lines = ['```goboard', 'size 9x9', 'B D4', '```'];
    expect(cyclePointInSection(lines, 'size 9x9\nB D4', 4, 4, true)).toEqual({ from: 3, to: 3, insert: ['W E5'] });
  });

  it('deletes the line of a removed stone', () => {
    const lines = ['```goboard', 'size 9x9', 'W D4', '```'];
    expect(cyclePointInSection(lines, 'size 9x9\nW D4', 3, 3)).toEqual({ from: 2, to: 3, insert: [] });
  });

  it('covers both lines when a stone moves from one line to another', () => {
    const lines = ['```goboard', 'B C3-C5, C9', 'W A2-A3, G9', '```'];
    expect(cyclePointInSection(lines, 'B C3-C5, C9\nW A2-A3, G9', 2, 3)).toEqual({
      from: 1,
      to: 3,
      insert: ['B C3, C5, C9', 'W A2-A3, G9, C4'],
    });
  });

  it('keeps the callout prefix on changed lines', () => {
    const lines = ['> [!note] Joseki', '> ```goboard', '> size 9x9', '> B C3', '> ```'];
    expect(cyclePointInSection(lines, 'size 9x9\nB C3', 3, 3)).toEqual({ from: 3, to: 4, insert: ['> B C3, D4'] });
  });

  it('returns null when the block cannot be found', () => {
    expect(cyclePointInSection(['Some text'], 'B C3', 3, 3)).toBeNull();
  });
});
