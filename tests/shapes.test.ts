import { Parser, ShapeParser } from '../src/parser';
import { Mapper } from '../src/mapper';
import { Renderer } from '../src/renderer';
import { Board, Instruction, IntervalPosition, ParseResult, PointContent, ShapeInstruction, SinglePosition, createRenderParams } from '../src/models';

describe('ShapeParser', () => {
  const parser = new ShapeParser();

  it('recognises the four shapes in any case', () => {
    expect(parser.isApplicable('triangle D4')).toBe(true);
    expect(parser.isApplicable('square D4')).toBe(true);
    expect(parser.isApplicable('circle D4')).toBe(true);
    expect(parser.isApplicable('cross D4')).toBe(true);
    expect(parser.isApplicable('  Triangle   D4, E5')).toBe(true);
    expect(parser.isApplicable('CROSS A1-A3')).toBe(true);
  });

  it('does not take other lines', () => {
    expect(parser.isApplicable('B D4')).toBe(false);
    expect(parser.isApplicable('(A) D4')).toBe(false);
    expect(parser.isApplicable('star D4')).toBe(false);
    expect(parser.isApplicable('triangle')).toBe(false);
    expect(parser.isApplicable('triangleD4')).toBe(false);
  });

  it('parses points and intervals', () => {
    const result = parser.parse('Square D4, A1-A3', 1, ParseResult.create());
    expect(result.errors).toEqual([]);
    expect(result.instructions).toEqual([
      new ShapeInstruction('square', [new SinglePosition(3, 3), new IntervalPosition(new SinglePosition(0, 0), new SinglePosition(0, 2))]),
    ]);
  });

  it('reports invalid coordinates', () => {
    const result = parser.parse('circle D4, ??', 3, ParseResult.create());
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].line).toBe(3);
  });
});

describe('shapes on the board', () => {
  const parser = new Parser();
  const mapper = new Mapper();

  const toBoard = (source: string): Board => {
    const parseResult = parser.parse(source);
    expect(parseResult.errors).toEqual([]);
    return mapper.map(parseResult);
  };

  it('keeps moves and shapes in the order they are written', () => {
    const result = parser.parse('B D4\ntriangle D4\nW E5');
    expect(result.instructions.map(instruction => instruction.constructor)).toEqual([Instruction, ShapeInstruction, Instruction]);
  });

  it('marks an empty point', () => {
    const point = toBoard('size 9x9\ncross D4').points[3][3];
    expect(point.content).toBe(PointContent.Empty);
    expect(point.shape).toBe('cross');
    expect(point.mark).toBeNull();
  });

  it('marks a stone without changing it', () => {
    const point = toBoard('size 9x9\nW D4\ntriangle D4').points[3][3];
    expect(point.content).toBe(PointContent.White);
    expect(point.shape).toBe('triangle');
  });

  it('keeps the shape when a plain stone is placed afterwards', () => {
    const point = toBoard('size 9x9\ntriangle D4\nB D4').points[3][3];
    expect(point.content).toBe(PointContent.Black);
    expect(point.shape).toBe('triangle');
  });

  it('fills an interval', () => {
    const board = toBoard('size 9x9\ncircle A1-B2');
    expect([board.points[0][0], board.points[0][1], board.points[1][0], board.points[1][1]].map(point => point.shape))
      .toEqual(['circle', 'circle', 'circle', 'circle']);
    expect(board.points[2][2].shape).toBeNull();
  });

  it('lets the later of two shapes win', () => {
    expect(toBoard('size 9x9\ncircle D4\nsquare D4').points[3][3].shape).toBe('square');
  });

  it('replaces a number or letter with a shape written after it', () => {
    const point = toBoard('size 9x9\nB(1) D4\nsquare D4').points[3][3];
    expect(point.content).toBe(PointContent.Black);
    expect(point.mark).toBeNull();
    expect(point.shape).toBe('square');
  });

  it('replaces a shape with a number or letter written after it', () => {
    const point = toBoard('size 9x9\nsquare D4\nB(1) D4').points[3][3];
    expect(point.mark).toBe('1');
    expect(point.shape).toBeNull();
  });

  it('ignores shapes outside the board', () => {
    const board = toBoard('size 9x9\ntriangle T19');
    expect(board.points.flat().every(point => point.shape === null)).toBe(true);
  });

  it('does not count shapes as stones for the automatic viewport', () => {
    const board = toBoard('size 9x9\nviewport auto\nB C3, D4\ntriangle H8');
    expect([board.boundLeft, board.boundRight, board.boundTop, board.boundBottom]).toEqual([2, 3, 2, 3]);
  });
});

describe('rendering shapes', () => {
  const parser = new Parser();
  const mapper = new Mapper();
  const renderer = new Renderer();

  const render = (source: string): SVGElement =>
    renderer.render(mapper.map(parser.parse(source)), createRenderParams());

  it('draws one element per marked point', () => {
    const svg = render('size 9x9\nB C3\nW C5\ntriangle C3, C5, C7\nsquare D4\ncircle E5\ncross F6');
    expect(svg.querySelectorAll('.go-board-shape')).toHaveLength(6);
    expect(svg.querySelectorAll('.go-board-shape-triangle')).toHaveLength(3);
    expect(svg.querySelectorAll('polygon.go-board-shape-triangle')).toHaveLength(3);
    expect(svg.querySelectorAll('rect.go-board-shape-square')).toHaveLength(1);
    expect(svg.querySelectorAll('circle.go-board-shape-circle')).toHaveLength(1);
    expect(svg.querySelectorAll('path.go-board-shape-cross')).toHaveLength(1);
  });

  it('picks the colour that contrasts with what is on the point', () => {
    const svg = render('size 9x9\nB C3\nW C5\ntriangle C3, C5, C7');
    const classes = Array.from(svg.querySelectorAll('.go-board-shape-triangle')).map(element => element.getAttribute('class'));
    expect(classes.filter(name => name?.includes('go-board-shape-white'))).toHaveLength(1);
    expect(classes.filter(name => name?.includes('go-board-shape-black'))).toHaveLength(1);
    expect(classes.filter(name => name?.includes('go-board-shape-empty'))).toHaveLength(1);
  });

  it('draws no text mark for a shape', () => {
    const svg = render('size 9x9\nB(1) D4\nsquare D4');
    expect(svg.querySelectorAll('.go-board-mark')).toHaveLength(0);
    expect(svg.querySelectorAll('.go-board-shape')).toHaveLength(1);
  });

  it('leaves boards without shapes untouched', () => {
    expect(render('size 9x9\nB(1) D4\n(A) E5').querySelectorAll('.go-board-shape')).toHaveLength(0);
  });
});
