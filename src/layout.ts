import { Board, RenderParams, COORDINATE_SIDES } from './models';

/**
 * Geometry of a rendered board in SVG user units.
 * Shared by the renderer and by the click handling, so both agree on where the points are.
 */
export type BoardLayout = {
    /** Distance from the SVG edge to the outermost visible lines */
    readonly padding: number;
    readonly stepX: number;
    readonly stepY: number;
    readonly totalWidth: number;
    readonly totalHeight: number;
    /** Visible part of the board, as 0-based board indices */
    readonly boundLeft: number;
    readonly boundRight: number;
    readonly boundTop: number;
    readonly boundBottom: number;
    readonly visibleCols: number;
    readonly visibleRows: number;
    /** Last column and row of the full board */
    readonly fullRight: number;
    readonly fullBottom: number;
};

export function computeBoardLayout(source: Board, params: RenderParams, fontSize: number): BoardLayout {
    const boardSize = source.points.length;
    const boardWidth = source.points[0]?.length ?? boardSize;
    const fullLeft = 0;
    const fullTop = 0;
    const fullRight = boardWidth - 1;
    const fullBottom = boardSize - 1;
    const boundLeft = Math.max(fullLeft, Math.min(source.boundLeft, fullRight));
    const boundRight = Math.min(fullRight, Math.max(source.boundRight, fullLeft));
    const boundTop = Math.max(fullTop, Math.min(source.boundTop, fullBottom));
    const boundBottom = Math.min(fullBottom, Math.max(source.boundBottom, fullTop));

    // Увеличенные отступы для координат, чтобы камни не закрывали подписи
    // Padding зависит от того, какие стороны выбраны для координат
    const hasAnyCoordinates =
        source.coordinateSides.has(COORDINATE_SIDES.LEFT) ||
        source.coordinateSides.has(COORDINATE_SIDES.RIGHT) ||
        source.coordinateSides.has(COORDINATE_SIDES.TOP) ||
        source.coordinateSides.has(COORDINATE_SIDES.BOTTOM);
    const padding = hasAnyCoordinates ? fontSize * 2.5 : 20;

    // Рассчитываем размер ячейки на основе полного размера доски
    // Сначала находим размер для полной доски
    const minCellSize = fontSize * 2.5;
    const fullCalculatedSize = Math.max(minCellSize * Math.max(boardWidth - 1, boardSize - 1), 200);
    const fullTotalWidth = Math.max(params.width, fullCalculatedSize);
    const fullTotalHeight = Math.max(params.height, fullCalculatedSize);
    const fullInnerWidth = fullTotalWidth - 2 * padding;
    const fullInnerHeight = fullTotalHeight - 2 * padding;

    // Шаг ячеек на основе полного размера доски (размер ячейки остается постоянным)
    const stepX = boardWidth > 1 ? fullInnerWidth / (boardWidth - 1) : 0;
    const stepY = boardSize > 1 ? fullInnerHeight / (boardSize - 1) : 0;

    // Теперь рассчитываем размер SVG для видимой области
    const visibleCols = boundRight - boundLeft + 1;
    const visibleRows = boundBottom - boundTop + 1;
    const visibleInnerWidth = visibleCols > 1 ? stepX * (visibleCols - 1) : 0;
    const visibleInnerHeight = visibleRows > 1 ? stepY * (visibleRows - 1) : 0;
    const totalWidth = visibleInnerWidth + 2 * padding;
    const totalHeight = visibleInnerHeight + 2 * padding;

    return {
        padding,
        stepX,
        stepY,
        totalWidth,
        totalHeight,
        boundLeft,
        boundRight,
        boundTop,
        boundBottom,
        visibleCols,
        visibleRows,
        fullRight,
        fullBottom,
    };
}

function nearestLine(offset: number, step: number, count: number, reach: number): number | null {
    if (step <= 0 || count <= 1) {
        return Math.abs(offset) <= reach ? 0 : null;
    }
    const index = Math.round(offset / step);
    return index >= 0 && index < count ? index : null;
}

/**
 * Finds the board point nearest to a position inside the SVG.
 * Returns 0-based board indices (y counts from the bottom row, as in the DSL),
 * or null when the position is outside the visible grid — in the margins or on the coordinates.
 */
export function hitTestBoard(layout: BoardLayout, svgX: number, svgY: number): { x: number; y: number } | null {
    const reach = Math.max(layout.stepX, layout.stepY) / 2 || layout.padding / 2;
    const col = nearestLine(svgX - layout.padding, layout.stepX, layout.visibleCols, reach);
    const row = nearestLine(svgY - layout.padding, layout.stepY, layout.visibleRows, reach);
    if (col === null || row === null) return null;

    // SVG rows run top to bottom, board rows bottom to top
    return {
        x: layout.boundLeft + col,
        y: layout.boundTop + (layout.visibleRows - 1 - row),
    };
}
