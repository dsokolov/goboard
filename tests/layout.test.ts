import { computeBoardLayout, hitTestBoard } from '../src/layout';
import { Parser } from '../src/parser';
import { Mapper } from '../src/mapper';
import { Renderer } from '../src/renderer';
import { Board, createRenderParams } from '../src/models';

function board(source: string): Board {
  return new Mapper().map(new Parser().parse(source));
}

describe('computeBoardLayout', () => {
  it('lays out a full 9x9 board', () => {
    const layout = computeBoardLayout(board('size 9x9'), createRenderParams(), 16);

    expect(layout.padding).toBe(40);
    expect(layout.stepX).toBe(30);
    expect(layout.stepY).toBe(30);
    expect(layout.totalWidth).toBe(320);
    expect(layout.totalHeight).toBe(320);
    expect(layout.visibleCols).toBe(9);
    expect(layout.visibleRows).toBe(9);
  });

  it('keeps the cell size and shrinks the area for a viewport', () => {
    const layout = computeBoardLayout(board('size 9x9\nviewport C3-G5'), createRenderParams(), 16);

    expect(layout.stepX).toBe(30);
    expect(layout.boundLeft).toBe(2);
    expect(layout.boundRight).toBe(6);
    expect(layout.boundTop).toBe(2);
    expect(layout.boundBottom).toBe(4);
    expect(layout.totalWidth).toBe(200);
    expect(layout.totalHeight).toBe(140);
  });
});

describe('hitTestBoard', () => {
  const layout = computeBoardLayout(board('size 9x9'), createRenderParams(), 16);

  it('maps the corners of the grid', () => {
    expect(hitTestBoard(layout, 40, 40)).toEqual({ x: 0, y: 8 }); // A9, top left
    expect(hitTestBoard(layout, 280, 40)).toEqual({ x: 8, y: 8 }); // J9, top right
    expect(hitTestBoard(layout, 40, 280)).toEqual({ x: 0, y: 0 }); // A1, bottom left
    expect(hitTestBoard(layout, 280, 280)).toEqual({ x: 8, y: 0 }); // J1, bottom right
  });

  it('snaps to the nearest point', () => {
    // D4 is at (130, 190)
    expect(hitTestBoard(layout, 130, 190)).toEqual({ x: 3, y: 3 });
    expect(hitTestBoard(layout, 142, 178)).toEqual({ x: 3, y: 3 });
    expect(hitTestBoard(layout, 118, 203)).toEqual({ x: 3, y: 3 });
    expect(hitTestBoard(layout, 146, 190)).toEqual({ x: 4, y: 3 });
  });

  it('accepts positions up to half a cell outside the edge lines', () => {
    expect(hitTestBoard(layout, 28, 292)).toEqual({ x: 0, y: 0 });
  });

  it('returns null in the margins', () => {
    expect(hitTestBoard(layout, 10, 150)).toBeNull();
    expect(hitTestBoard(layout, 150, 10)).toBeNull();
    expect(hitTestBoard(layout, 310, 150)).toBeNull();
    expect(hitTestBoard(layout, 150, 310)).toBeNull();
  });

  it('takes the viewport into account', () => {
    const cropped = computeBoardLayout(board('size 9x9\nviewport C3-G5'), createRenderParams(), 16);

    expect(hitTestBoard(cropped, 40, 40)).toEqual({ x: 2, y: 4 }); // C5, top left
    expect(hitTestBoard(cropped, 160, 100)).toEqual({ x: 6, y: 2 }); // G3, bottom right
  });

  it('handles a viewport of a single column', () => {
    const column = computeBoardLayout(board('size 9x9\nviewport C1-C9'), createRenderParams(), 16);

    expect(hitTestBoard(column, 40, 40)).toEqual({ x: 2, y: 8 });
    expect(hitTestBoard(column, 50, 280)).toEqual({ x: 2, y: 0 });
    expect(hitTestBoard(column, 60, 280)).toBeNull();
  });

  it('agrees with where the renderer draws the stones', () => {
    const cases = ['size 9x9\nB D4', 'size 13x13\ncoordinates off\nW K10', 'B Q16\nviewport K10-T19', 'size 9x9\nviewport auto\nB C3, E5\nW G7'];
    for (const source of cases) {
      const rendered = board(source);
      const { svg, layout: renderedLayout } = new Renderer().renderWithLayout(rendered, createRenderParams());

      const stones = Array.from(svg.querySelectorAll('circle.go-stone'));
      expect(stones.length).toBeGreaterThan(0);
      for (const stone of stones) {
        const cx = parseFloat(stone.getAttribute('cx')!);
        const cy = parseFloat(stone.getAttribute('cy')!);
        const hit = hitTestBoard(renderedLayout, cx, cy)!;
        const expected = stone.classList.contains('go-stone-black') ? 'black' : 'white';
        expect(rendered.points[hit.y][hit.x].content).toBe(expected);
      }
    }
  });
});
