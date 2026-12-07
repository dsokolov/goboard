import { BoardSize, ParseResult, Instruction, StoneColor, Stone, StoneNone, Color, SinglePosition, IntervalPosition, Board, Point, PointContent, Viewport, ShapeInstruction, makeHoshiPointKey } from "./models";

export class Mapper {
    map(source: ParseResult): Board {
        // Проверяем, если это ParseResult с ошибками
        if (source.errors.length > 0) {
            throw new Error(`Parse errors: ${source.errors.map(e => e.message).join(', ')}`);
        }
        
        const { boardSize, instructions, coordinateSides } = source;
        const points: Point[][] = [];
        
        // Создаем пустую доску
        // points[y][x] где y - строка (row), x - колонка (column)
        for (let i = 0; i < boardSize.height; i++) {
            points[i] = [];
            for (let j = 0; j < boardSize.width; j++) {
                // hasHoshi принимает (x, y) = (колонка, строка)
                const hoshi = this.shouldHaveHoshi(source, boardSize, j, i);
                points[i][j] = new Point(PointContent.Empty, null, hoshi);
            }
        }
        
        // Применяем инструкции
        for (const instruction of instructions) {
            if (instruction instanceof ShapeInstruction) {
                this.applyShape(points, instruction);
            } else {
                this.applyInstruction(points, instruction);
            }
        }
        
        // Рассчитываем границы отображения (bounds)
        const viewport = source.viewport;
        const bounds = viewport?.auto
            ? this.computeAutoViewportBounds(points, boardSize)
            : this.mapViewport(boardSize, viewport);

        return new Board(points, coordinateSides, bounds.boundLeft, bounds.boundRight, bounds.boundTop, bounds.boundBottom);
    }
    
    private mapViewport(boardSize: BoardSize, viewport: Viewport | null): {
        boundLeft: number;
        boundRight: number;
        boundTop: number;
        boundBottom: number;
    } {
        const fullLeft = 0;
        const fullTop = 0;
        const fullRight = boardSize.width - 1;
        const fullBottom = boardSize.height - 1;

        let boundLeft = fullLeft;
        let boundRight = fullRight;
        let boundTop = fullTop;
        let boundBottom = fullBottom;

        if (viewport) {
            const startX = viewport.start.x;
            const startY = viewport.start.y;
            const endX = viewport.end.x;
            const endY = viewport.end.y;

            boundLeft = Math.max(fullLeft, Math.min(startX, endX));
            boundRight = Math.min(fullRight, Math.max(startX, endX));
            boundTop = Math.max(fullTop, Math.min(startY, endY));
            boundBottom = Math.min(fullBottom, Math.max(startY, endY));
        }

        return { boundLeft, boundRight, boundTop, boundBottom };
    }

    private computeAutoViewportBounds(points: Point[][], boardSize: BoardSize): {
        boundLeft: number;
        boundRight: number;
        boundTop: number;
        boundBottom: number;
    } {
        const fullBounds = this.mapViewport(boardSize, null);
        let minX: number | null = null;
        let maxX: number | null = null;
        let minY: number | null = null;
        let maxY: number | null = null;

        for (let y = 0; y < points.length; y++) {
            for (let x = 0; x < points[y].length; x++) {
                const content = points[y][x].content;
                if (content !== PointContent.Black && content !== PointContent.White) {
                    continue;
                }
                if (minX === null || x < minX) minX = x;
                if (maxX === null || x > maxX) maxX = x;
                if (minY === null || y < minY) minY = y;
                if (maxY === null || y > maxY) maxY = y;
            }
        }

        if (minX === null || maxX === null || minY === null || maxY === null) {
            return fullBounds;
        }

        return {
            boundLeft: minX,
            boundRight: maxX,
            boundTop: minY,
            boundBottom: maxY,
        };
    }
    
    private applyInstruction(points: Point[][], instruction: Instruction): void {
        const content = this.mapStoneToContent(instruction.stone);
        const mark = instruction.mark.type === 'number' ? instruction.mark.n.toString() :
                     instruction.mark.type === 'letter' ? instruction.mark.letter : null;
        
        for (const position of instruction.positions) {
            if (position instanceof SinglePosition) {
                this.placeStone(points, position.x, position.y, content, mark);
            } else if (position instanceof IntervalPosition) {
                this.placeInterval(points, position, content, mark);
            }
        }
    }
    
    private placeStone(points: Point[][], x: number, y: number, content: PointContent, mark: string | null): void {
        if (y >= 0 && y < points.length && x >= 0 && x < points[y].length) {
            const existing = points[y][x];
            const hoshi = existing ? existing.hasHoshi : false;
            // A stone without a mark of its own keeps the shape that is on the point;
            // a number or a letter takes its place
            const shape = existing && mark === null ? existing.shape : null;
            points[y][x] = new Point(content, mark, hoshi, shape);
        }
    }

    /**
     * Puts a shape on the points. The stones stay as they are,
     * a number or a letter on the point gives way to the shape.
     */
    private applyShape(points: Point[][], instruction: ShapeInstruction): void {
        for (const position of instruction.positions) {
            const start = position instanceof IntervalPosition ? position.start : position;
            const end = position instanceof IntervalPosition ? position.end : position;
            for (let y = Math.min(start.y, end.y); y <= Math.max(start.y, end.y); y++) {
                for (let x = Math.min(start.x, end.x); x <= Math.max(start.x, end.x); x++) {
                    if (y >= 0 && y < points.length && x >= 0 && x < points[y].length) {
                        const existing = points[y][x];
                        points[y][x] = new Point(existing.content, null, existing.hasHoshi, instruction.shape);
                    }
                }
            }
        }
    }
    
    private placeInterval(points: Point[][], interval: IntervalPosition, content: PointContent, mark: string | null): void {
        const startX = interval.start.x;
        const startY = interval.start.y;
        const endX = interval.end.x;
        const endY = interval.end.y;
        
        // Определяем границы прямоугольника
        const minX = Math.min(startX, endX);
        const maxX = Math.max(startX, endX);
        const minY = Math.min(startY, endY);
        const maxY = Math.max(startY, endY);
        
        // Заполняем весь прямоугольник
        for (let y = minY; y <= maxY; y++) {
            for (let x = minX; x <= maxX; x++) {
                this.placeStone(points, x, y, content, mark);
            }
        }
    }
    
    private mapStoneToContent(stone: Stone): PointContent {
        if (stone instanceof StoneNone) {
            return PointContent.Empty;
        }
        if (stone instanceof StoneColor) {
            return stone.color === Color.Black ? PointContent.Black : 
                   stone.color === Color.White ? PointContent.White : 
                   PointContent.Empty;
        }
        return PointContent.Empty;
    }

    private shouldHaveHoshi(source: ParseResult, boardSize: BoardSize, x: number, y: number): boolean {
        if (source.customHoshiPoints !== null) {
            return source.customHoshiPoints.has(makeHoshiPointKey(x, y));
        }
        if (!source.showHoshi) {
            return false;
        }
        return this.hasStandardHoshi(boardSize, x, y);
    }

    /**
     * Проверяет, является ли позиция стандартной хоси (звездной точкой) для 9/13/19
     * @param boardSize Размер доски
     * @param x Колонка (0-based, A=0, B=1, ..., J=8, ...)
     * @param y Строка (0-based, 1=0, 2=1, ..., 9=8, ...)
     * @returns true если позиция является хоси
     */
    private hasStandardHoshi(boardSize: BoardSize, x: number, y: number): boolean {
        const key = `${boardSize.width}x${boardSize.height}`;
        
        // Стандартные позиции хоси для разных размеров досок
        if (key === '19x19') {
            // Для 19x19: позиции 3, 9, 15 (4-4, 10-10, 16-16 и их комбинации)
            // Координаты: x=колонка, y=строка
            const hoshiCoords = [3, 9, 15];
            return hoshiCoords.includes(x) && hoshiCoords.includes(y);
        }
        
        if (key === '13x13') {
            // Для 13x13: позиции 3, 6, 9 (4-4, 7-7, 10-10 и их комбинации)
            // Координаты: x=колонка, y=строка
            const hoshiCoords = [3, 6, 9];
            return hoshiCoords.includes(x) && hoshiCoords.includes(y);
        }
        
        if (key === '9x9') {
            // Для 9x9: стандартные позиции хоси согласно правилам Го
            // C3, G3, E5 (центр), C7, G7
            // В 0-based координатах [x, y]: (2,2), (6,2), (4,4), (2,6), (6,6)
            // где x - колонка (C=2, E=4, G=6), y - строка (3=2, 5=4, 7=6)
            const hoshiPositions: [number, number][] = [
                [2, 2], // C3
                [6, 2], // G3  
                [4, 4], // E5 (центр)
                [2, 6], // C7
                [6, 6]  // G7
            ];
            return hoshiPositions.some(([hx, hy]) => hx === x && hy === y);
        }
        
        return false;
    }
}
