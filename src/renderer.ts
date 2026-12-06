import { Board, MarkShape, PointContent, RenderParams, COORDINATE_SIDES } from "./models";
import { indexToLetter } from "./utils";
import { BoardLayout, computeBoardLayout } from "./layout";

type TextAnchor = 'start' | 'middle' | 'end';
type DominantBaseline = 'auto' | 'text-bottom' | 'alphabetic' | 'ideographic' | 'middle' | 'central' | 'mathematical' | 'hanging' | 'text-top' | 'bottom' | 'center' | 'top';

// Outlines of the shape marks: SVG element and attributes, drawn around (0, 0) at a size of about 1
const SHAPE_OUTLINES: Record<MarkShape, [string, Record<string, string>]> = {
    circle: ['circle', { r: '1' }],
    square: ['rect', { x: '-0.9', y: '-0.9', width: '1.8', height: '1.8' }],
    triangle: ['polygon', { points: '0,-1.3 1.126,0.65 -1.126,0.65' }],
    cross: ['path', { d: 'M-0.85 -0.85L0.85 0.85M-0.85 0.85L0.85 -0.85' }],
};

export class Renderer {

    private getFontSizeFromCSS(): number {
        // Получаем размер шрифта из CSS переменных Obsidian
        const root = activeDocument.documentElement;
        const computedStyle = getComputedStyle(root);
        
        // Пытаемся получить размер шрифта из CSS переменной
        const fontSizeVar = computedStyle.getPropertyValue('--font-text-size').trim();
        if (fontSizeVar) {
            const fontSize = parseFloat(fontSizeVar);
            if (!isNaN(fontSize)) {
                return fontSize;
            }
        }
        
        // Fallback: получаем размер шрифта из body
        const bodyStyle = getComputedStyle(activeDocument.body);
        const bodyFontSize = parseFloat(bodyStyle.fontSize);
        return isNaN(bodyFontSize) ? 16 : bodyFontSize;
    }


    render(source: Board, params: RenderParams): SVGSVGElement {
        return this.renderWithLayout(source, params).svg;
    }

    /**
     * Renders the board and also returns its geometry,
     * which is needed to map clicks on the SVG back to board points.
     */
    renderWithLayout(source: Board, params: RenderParams): { svg: SVGSVGElement; layout: BoardLayout } {
        const svg = activeDocument.createElementNS('http://www.w3.org/2000/svg', 'svg');

        // Получаем размер шрифта из CSS для адаптивного размера доски
        const fontSize = this.getFontSizeFromCSS();
        const layout = computeBoardLayout(source, params, fontSize);
        const {
            padding, stepX, stepY, totalWidth, totalHeight,
            boundLeft, boundRight, boundTop, boundBottom,
            visibleCols, visibleRows, fullRight, fullBottom,
        } = layout;
        const fullLeft = 0;
        const fullTop = 0;

        const hasLeft = source.coordinateSides.has(COORDINATE_SIDES.LEFT);
        const hasRight = source.coordinateSides.has(COORDINATE_SIDES.RIGHT);
        const hasTop = source.coordinateSides.has(COORDINATE_SIDES.TOP);
        const hasBottom = source.coordinateSides.has(COORDINATE_SIDES.BOTTOM);
        
        svg.setAttribute('width', totalWidth.toString());
        svg.setAttribute('height', totalHeight.toString());
        svg.setAttribute('viewBox', `0 0 ${totalWidth} ${totalHeight}`);
        svg.classList.add('go-board-svg');

        // Фон доски
        const background = this.renderBackground(totalWidth, totalHeight);
        svg.appendChild(background);

        const localCols = visibleCols;
        const localRows = visibleRows;

        // Линии доски
        const protrude = Math.max(Math.min(stepX, stepY) * 0.3, 6);
        // Из-за инверсии оси Y (0 внизу в терминах доски, но сверху в SVG):
        // если viewport не касается верхней кромки доски (boundBottom < fullBottom), торчим вверх → уменьшаем yStart
        // если viewport не касается нижней кромки доски (boundTop > fullTop), торчим вниз  → увеличиваем yEnd
        const yStart = padding - (boundBottom < fullBottom ? protrude : 0);
        const yEnd = (totalHeight - padding) + (boundTop > fullTop ? protrude : 0);
        const xStart = padding - (boundLeft > fullLeft ? protrude : 0);
        const xEnd = (totalWidth - padding) + (boundRight < fullRight ? protrude : 0);

        for (let i = 0; i < localCols; i++) {
            const xPos = padding + i * stepX;
            const vLine = this.renderVerticalLines(yStart, yEnd, xPos);
            svg.appendChild(vLine);
        }
        for (let i = 0; i < localRows; i++) {
            const yPos = padding + i * stepY;
            const hLine = this.renderHorizontalLines(xStart, xEnd, yPos);
            svg.appendChild(hLine);
        }

        // Хоси (звездные точки)
        for (let y = boundTop; y <= boundBottom; y++) {
            for (let x = boundLeft; x <= boundRight; x++) {
                const point = source.points[y][x];
                if (point.hasHoshi) {
                    const relX = x - boundLeft;
                    const relY = y - boundTop;
                    const invertedYLocal = (localRows - 1) - relY;
                    const hoshi = this.renderHoshi(padding, padding, stepX, stepY, relX, invertedYLocal);
                    svg.appendChild(hoshi);
                }
            }
        }

        // Камни
        for (let y = boundTop; y <= boundBottom; y++) {
            for (let x = boundLeft; x <= boundRight; x++) {
                const point = source.points[y][x];
                if (point.content !== PointContent.Empty) {
                    const relX = x - boundLeft;
                    const relY = y - boundTop;
                    const invertedYLocal = (localRows - 1) - relY;
                    const circle = this.renderStone(
                        padding, padding, stepX, stepY, relX, invertedYLocal, point.content
                    );
                    svg.appendChild(circle);
                }
            }
        }

        // Рендеринг меток
        for (let y = boundTop; y <= boundBottom; y++) {
            for (let x = boundLeft; x <= boundRight; x++) {
                const point = source.points[y][x];
                if (point.mark) {
                    const relX = x - boundLeft;
                    const relY = y - boundTop;
                    const invertedYLocal = (localRows - 1) - relY;
                    const fontSize = this.getFontSizeFromCSS();
                    const markText = point.mark; // Полная метка
                    const text = this.renderMark(
                        padding, padding, stepX, stepY, relX, invertedYLocal, markText, fontSize, point.content
                    );
                    svg.appendChild(text);
                } else if (point.shape) {
                    const cx = padding + (x - boundLeft) * stepX;
                    const cy = padding + ((localRows - 1) - (y - boundTop)) * stepY;
                    svg.appendChild(this.renderShape(cx, cy, Math.min(stepX, stepY), point.shape, point.content));
                }
            }
        }

        // Координаты
        if (hasLeft) {
            this.renderLeftNumbers(svg, padding, stepX, stepY, localRows, padding, boundTop);
        }
        if (hasRight) {
            this.renderRightNumbers(svg, totalWidth, padding, stepX, stepY, localRows, padding, boundTop);
        }
        if (hasTop) {
            this.renderTopLetters(svg, padding, stepX, stepY, localCols, padding, boundLeft);
        }
        if (hasBottom) {
            this.renderBottomLetters(svg, padding, stepY, stepX, localCols, totalHeight, padding, boundLeft);
        }

        return { svg, layout };
    }

    private renderStone(
        paddingLeft: number,
        paddingTop: number,
        stepX: number,
        stepY: number,
        x: number,
        y: number,
        cell: PointContent
    ) {
        const circle = activeDocument.createElementNS('http://www.w3.org/2000/svg', 'circle');
        const cx = paddingLeft + x * stepX;
        const cy = paddingTop + y * stepY;
        circle.setAttribute('cx', cx.toString());
        circle.setAttribute('cy', cy.toString());
        
        // Рассчитываем радиус как расстояние между линиями умноженное на 0.8
        const radius = Math.min(stepX, stepY) * 0.46;
        circle.setAttribute('r', radius.toString());

        // Добавляем базовый класс для всех камней
        circle.classList.add('go-stone');
        
        if (cell === PointContent.Black) {
            circle.classList.add('go-stone-black');
        } else if (cell === PointContent.White) {
            circle.classList.add('go-stone-white');
        }
        return circle;
    }

    private renderHoshi(
        paddingLeft: number,
        paddingTop: number,
        stepX: number,
        stepY: number,
        x: number,
        y: number
    ) {
        const dot = activeDocument.createElementNS('http://www.w3.org/2000/svg', 'circle');
        const cx = paddingLeft + x * stepX;
        const cy = paddingTop + y * stepY;
        
        // Фиксированный радиус хоси (задается в CSS)
        dot.setAttribute('cx', cx.toString());
        dot.setAttribute('cy', cy.toString());
        dot.setAttribute('r', '1.5');
        dot.classList.add('go-board-hoshi');
        return dot;
    }

    private renderMark(
        paddingLeft: number,
        paddingTop: number,
        stepX: number,
        stepY: number,
        x: number,
        y: number,
        markText: string,
        fontSize: number,
        pointContent: PointContent
    ) {
        const text = activeDocument.createElementNS('http://www.w3.org/2000/svg', 'text');
        const cx = paddingLeft + x * stepX;
        const cy = paddingTop + y * stepY;
        
        text.setAttribute('x', cx.toString());
        text.setAttribute('y', cy.toString());
        text.setAttribute('font-size', fontSize.toString());
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('dominant-baseline', 'central');
        text.classList.add('go-board-mark');
        
        // Контрастный цвет метки: на черном камне - белый, на белом камне - черный
        // На пустой клетке - цвет линий
        if (pointContent === PointContent.Black) {
            text.classList.add('go-board-mark-white');
        } else if (pointContent === PointContent.White) {
            text.classList.add('go-board-mark-black');
        } else {
            // Отметка на пустой клетке - используем цвет линий
            text.classList.add('go-board-mark-empty');
        }
        
        text.textContent = markText;
        return text;
    }

    /**
     * Draws a shape mark centred on a point: the outline from SHAPE_OUTLINES, moved to the point
     * and scaled. `cellSize` is the distance between two neighbouring lines.
     */
    private renderShape(cx: number, cy: number, cellSize: number, shape: MarkShape, pointContent: PointContent): SVGElement {
        const [tag, attributes] = SHAPE_OUTLINES[shape];
        const element = activeDocument.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const name of Object.keys(attributes)) {
            element.setAttribute(name, attributes[name]);
        }
        // A stone has a radius of 0.46 of the cell
        const scale = cellSize * 0.22;
        element.setAttribute('transform', `translate(${cx} ${cy}) scale(${scale})`);
        element.setAttribute('stroke-width', (Math.max(cellSize * 0.06, 1.5) / scale).toString());
        element.setAttribute('stroke-linejoin', 'round');
        element.setAttribute('stroke-linecap', 'round');

        // Контрастный цвет, как у текстовых меток: на черном камне - белый, на белом - черный
        const contrast = pointContent === PointContent.Black ? 'white' : pointContent === PointContent.White ? 'black' : 'empty';
        element.classList.add('go-board-shape', `go-board-shape-${shape}`, `go-board-shape-${contrast}`);
        return element;
    }

    private renderHorizontalLines(xStart: number, xEnd: number, yPos: number) {
        const hLine = activeDocument.createElementNS('http://www.w3.org/2000/svg', 'line');
        hLine.setAttribute('x1', xStart.toString());
        hLine.setAttribute('y1', yPos.toString());
        hLine.setAttribute('x2', xEnd.toString());
        hLine.setAttribute('y2', yPos.toString());
        hLine.classList.add('go-board-line');
        return hLine;
    }

    private renderVerticalLines(yStart: number, yEnd: number, xPos: number) {
        const vLine = activeDocument.createElementNS('http://www.w3.org/2000/svg', 'line');
        vLine.setAttribute('x1', xPos.toString());
        vLine.setAttribute('y1', yStart.toString());
        vLine.setAttribute('x2', xPos.toString());
        vLine.setAttribute('y2', yEnd.toString());
        vLine.classList.add('go-board-line');
        return vLine;
    }

    private renderBackground(totalWidth: number, totalHeight: number) {
        const background = activeDocument.createElementNS('http://www.w3.org/2000/svg', 'rect');
        background.setAttribute('x', '0');
        background.setAttribute('y', '0');
        background.setAttribute('width', totalWidth.toString());
        background.setAttribute('height', totalHeight.toString());
        background.classList.add('go-board-background');
        return background;
    }

    private renderLeftNumbers(svg: SVGElement, paddingLeft: number, _stepX: number, stepY: number, localRows: number, paddingTop: number, globalRowStart: number) {
        const fontSize = this.getFontSizeFromCSS();
        for (let i = 0; i < localRows; i++) {
            const invertedI = localRows - 1 - i;
            const yPos = paddingTop + invertedI * stepY;
            const label = (globalRowStart + i + 1).toString();
            // Увеличенный отступ для координат, чтобы камни не закрывали их
            const gap = Math.max(8, fontSize * 1.2);
            const x = paddingLeft - gap;
            const text = this.renderCoordinateSymbol(x, yPos, label, fontSize, 'end', 'middle');
            svg.appendChild(text);
        }
    }

    private renderBottomLetters(svg: SVGElement, paddingLeft: number, _stepY: number, stepX: number, localCols: number, totalHeight: number, paddingBottom: number, globalColStart: number) {
        const fontSize = this.getFontSizeFromCSS();
        for (let i = 0; i < localCols; i++) {
            const xPos = paddingLeft + i * stepX;
            const label = indexToLetter(globalColStart + i);
            const gap = Math.max(8, fontSize * 1.2);
            const y = totalHeight - paddingBottom + gap;
            const text = this.renderCoordinateSymbol(xPos, y, label, fontSize, 'middle', 'hanging');
            svg.appendChild(text);
        }
    }

    private renderTopLetters(svg: SVGElement, paddingLeft: number, stepX: number, _stepY: number, localCols: number, paddingTop: number, globalColStart: number) {
        const fontSize = this.getFontSizeFromCSS();
        for (let i = 0; i < localCols; i++) {
            const xPos = paddingLeft + i * stepX;
            const label = indexToLetter(globalColStart + i);
            const gap = Math.max(8, fontSize * 1.2);
            const y = paddingTop - gap;
            const text = this.renderCoordinateSymbol(xPos, y, label, fontSize, 'middle', 'bottom');
            svg.appendChild(text);
        }
    }

    private renderRightNumbers(svg: SVGElement, totalWidth: number, paddingRight: number, _stepX: number, stepY: number, localRows: number, paddingTop: number, globalRowStart: number) {
        const fontSize = this.getFontSizeFromCSS();
        for (let i = 0; i < localRows; i++) {
            const invertedI = localRows - 1 - i;
            const yPos = paddingTop + invertedI * stepY;
            const label = (globalRowStart + i + 1).toString();
            const gap = Math.max(8, fontSize * 1.2);
            const x = totalWidth - paddingRight + gap;
            const text = this.renderCoordinateSymbol(x, yPos, label, fontSize, 'start', 'middle');
            svg.appendChild(text);
        }
    }

    private renderCoordinateSymbol(
        x: number,
        y: number,
        label: string,
        fontSize: number,
        textAnchor: TextAnchor,
        dominantBaseline: DominantBaseline
    ): SVGElement {
        const text = activeDocument.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', x.toString());
        text.setAttribute('y', y.toString());
        text.setAttribute('font-size', fontSize.toString());
        text.setAttribute('text-anchor', textAnchor);
        text.setAttribute('dominant-baseline', dominantBaseline);
        text.classList.add('go-board-coordinate');
        text.textContent = label;
        return text;
    }
}
