import { ParseError, ParseResult, Instruction, Position, StoneColor, StoneNone, Stone, Color, SinglePosition, IntervalPosition, Viewport, MarkNone, MarkNumber, MarkLetter, MarkShape, MARK_SHAPES, ShapeInstruction, normalizeCoordinateSides, parseHoshiValue } from "./models";
import { parseCoordinate } from "./utils";
import { GoBoardPluginSettings, DEFAULT_SETTINGS } from "./settings";

export class Parser {

    private lineParsers: LineParser[] = [
        new BoardSizeParser(),
        new CoordinatesParser(),
        new ViewportParser(),
        new MoveParser(),
        new ShapeParser(),
        new HoshiParser(),
    ];

    parse(source: string, settings: GoBoardPluginSettings = DEFAULT_SETTINGS): ParseResult {
        const lines = source.trim().split('\n');
        let result: ParseResult = ParseResult.create(settings);
        
        for (let lineNumber = 1; lineNumber <= lines.length; lineNumber++) {
            const line = lines[lineNumber - 1];
            const trimmedLine = line.trim();
            if (!trimmedLine) continue;

            let lineProcessed = false;

            for (const parser of this.lineParsers) {
                if (parser.isApplicable(trimmedLine)) {
                    result = parser.parse(trimmedLine, lineNumber, result);
                    lineProcessed = true;
                    break;
                }
            }
            
            if (!lineProcessed) {
                result = new ParseResult(
                    result.instructions,
                    result.boardSize,
                    result.coordinateSides,
                    [...result.errors, new ParseError(lineNumber, `Unknown format: ${trimmedLine}`)],
                    result.viewport,
                    result.showHoshi,
                    result.customHoshiPoints
                );
            }
        }
        
        return result;
    }
}

interface LineParser {
    isApplicable(line: string): boolean;
    parse(line: string, lineNumber: number, currentResult: ParseResult): ParseResult;
}

export class BoardSizeParser implements LineParser {
    isApplicable(line: string): boolean {
        return line.trim().match(/^size\s/i) !== null;
    }
    parse(line: string, lineNumber: number, currentResult: ParseResult): ParseResult {
        const trimmedLine = line.trim();
        const sizeMatch = trimmedLine.match(/size\s+(\d+)x(\d+)/i);
        if (sizeMatch) {
            const width = parseInt(sizeMatch[1], 10);
            const height = parseInt(sizeMatch[2], 10);
            if (isNaN(width) || isNaN(height) || width <= 0 || height <= 0) {
                const errors = [...currentResult.errors, new ParseError(lineNumber, `Invalid board size: ${trimmedLine}`)];
                return new ParseResult(currentResult.instructions, currentResult.boardSize, currentResult.coordinateSides, errors, currentResult.viewport, currentResult.showHoshi, currentResult.customHoshiPoints);
            } else {
                return new ParseResult(currentResult.instructions, { width, height }, currentResult.coordinateSides, currentResult.errors, currentResult.viewport, currentResult.showHoshi, currentResult.customHoshiPoints);
            }
        }
        const errors = [...currentResult.errors, new ParseError(lineNumber, `Invalid board size format: ${trimmedLine}`)];
        return new ParseResult(currentResult.instructions, currentResult.boardSize, currentResult.coordinateSides, errors, currentResult.viewport, currentResult.showHoshi, currentResult.customHoshiPoints);
    }
}

export class CoordinatesParser implements LineParser {
    isApplicable(line: string): boolean {
        const trimmed = line.trim();
        // Поддерживаем старый формат (on/off) и новый формат (стороны)
        return trimmed.match(/^coordinates\s+/i) !== null;
    }
    parse(line: string, lineNumber: number, currentResult: ParseResult): ParseResult {
        const trimmedLine = line.trim();
        const coordsMatch = trimmedLine.match(/^coordinates\s+(.+)$/i);
        if (coordsMatch) {
            const value = coordsMatch[1].trim();
            const coordinateSides = normalizeCoordinateSides(value);
            
            // Проверяем, что значение было распознано (для старых форматов on/off или новых форматов сторон)
            const normalizedValue = value.trim().toLowerCase();
            const isOldFormat = ['on', 'off'].includes(normalizedValue);
            const isValidSide = ['top', 'bottom', 'left', 'right'].includes(normalizedValue);
            const isCombination = normalizedValue.split(/[,\s]+/).some(s => ['top', 'bottom', 'left', 'right'].includes(s.trim()));
            const isDisabledValue = ['none', 'no', 'false', 'disabled'].includes(normalizedValue);
            const isEnabledValue = ['yes', 'enabled'].includes(normalizedValue);
            
            if (isOldFormat || isValidSide || isCombination || isDisabledValue || isEnabledValue) {
                return new ParseResult(
                    currentResult.instructions,
                    currentResult.boardSize,
                    coordinateSides,
                    currentResult.errors,
                    currentResult.viewport,
                    currentResult.showHoshi,
                    currentResult.customHoshiPoints
                );
            }
            
            // Невалидное значение
            const errors = [...currentResult.errors, new ParseError(lineNumber, `Invalid coordinates format: ${trimmedLine}`)];
            return new ParseResult(currentResult.instructions, currentResult.boardSize, currentResult.coordinateSides, errors, currentResult.viewport, currentResult.showHoshi, currentResult.customHoshiPoints);
        }
        // This shouldn't happen if isApplicable is correct, but handle it anyway
        const errors = [...currentResult.errors, new ParseError(lineNumber, `Invalid coordinates format: ${trimmedLine}`)];
        return new ParseResult(currentResult.instructions, currentResult.boardSize, currentResult.coordinateSides, errors, currentResult.viewport, currentResult.showHoshi, currentResult.customHoshiPoints);
    }
}

export class ViewportParser implements LineParser {
    isApplicable(line: string): boolean {
        return line.trim().toLowerCase().startsWith('viewport');
    }
    parse(line: string, lineNumber: number, currentResult: ParseResult): ParseResult {
        const trimmedLine = line.trim();
        if (/^viewport\s+auto\s*$/i.test(trimmedLine)) {
            return new ParseResult(
                currentResult.instructions,
                currentResult.boardSize,
                currentResult.coordinateSides,
                currentResult.errors,
                Viewport.auto(),
                currentResult.showHoshi,
                currentResult.customHoshiPoints
            );
        }
        const viewportMatch = trimmedLine.match(/^viewport\s+([^\s]+)\s*-\s*([^\s]+)$/i);
        if (!viewportMatch) {
            const errors = [...currentResult.errors, new ParseError(lineNumber, 'Invalid viewport format')];
            return new ParseResult(
                currentResult.instructions,
                currentResult.boardSize,
                currentResult.coordinateSides,
                errors,
                currentResult.viewport,
                currentResult.showHoshi,
                currentResult.customHoshiPoints
            );
        }
        const start = parseCoordinate(viewportMatch[1]);
        const end = parseCoordinate(viewportMatch[2]);
        if (!start || !end) {
            const errors = [...currentResult.errors, new ParseError(lineNumber, 'Invalid viewport coordinates')];
            return new ParseResult(
                currentResult.instructions,
                currentResult.boardSize,
                currentResult.coordinateSides,
                errors,
                currentResult.viewport,
                currentResult.showHoshi,
                currentResult.customHoshiPoints
            );
        }
        const viewport = new Viewport(new SinglePosition(start.x, start.y), new SinglePosition(end.x, end.y));
        return new ParseResult(
            currentResult.instructions,
            currentResult.boardSize,
            currentResult.coordinateSides,
            currentResult.errors,
            viewport,
            currentResult.showHoshi,
            currentResult.customHoshiPoints
        );
    }
}

export class MoveParser implements LineParser {
    isApplicable(line: string): boolean {
        const trimmed = line.trim();
        // Match: B A1, W A1, B(1) A1, B(A) A1, (A) A1, etc.
        // For letters: only single letter [A-Za-z], not [A-Za-z]+
        return trimmed.match(/^([BW])(?:\(([A-Za-z0-9]+)\))?\s+(.+)$/i) !== null ||
               trimmed.match(/^\(([A-Za-z])\)\s+(.+)$/i) !== null;
    }
    parse(line: string, lineNumber: number, currentResult: ParseResult): ParseResult {
        const trimmedLine = line.trim();
        
        // Try to match format with color: B A1, B(1) A1, B(A) A1, W(B) A1, etc.
        let moveMatch = trimmedLine.match(/^([BW])(?:\(([A-Za-z0-9]+)\))?\s+(.+)$/i);
        
        let stone: Stone;
        let mark: MarkNone | MarkNumber | MarkLetter;
        let coordinatesStr: string;
        
        if (moveMatch) {
            const colorStr = moveMatch[1].toUpperCase();
            const markStr = moveMatch[2]; // May be undefined if no parentheses
            coordinatesStr = moveMatch[3];
            stone = colorStr === 'B' ? new StoneColor(Color.Black) : new StoneColor(Color.White);
            
            // Create mark based on what's in parentheses
            if (markStr) {
                // Check if it's a number or single letter (A-Z)
                if (/^\d+$/.test(markStr)) {
                    mark = new MarkNumber(parseInt(markStr, 10));
                } else if (/^[A-Za-z]$/.test(markStr)) {
                    // It's a single letter - validate it's exactly one letter
                    mark = new MarkLetter(markStr.toUpperCase());
                } else {
                    // Invalid mark format - multiple letters or invalid characters
                    const errors = [...currentResult.errors, new ParseError(lineNumber, `Invalid mark format: mark must be a single letter (A-Z) or a number, got: ${markStr}`)];
                    return new ParseResult(
                        currentResult.instructions,
                        currentResult.boardSize,
                        currentResult.coordinateSides,
                        errors,
                        currentResult.viewport,
                        currentResult.showHoshi,
                        currentResult.customHoshiPoints
                    );
                }
            } else {
                mark = new MarkNone();
            }
        } else {
            // Try to match format without color: (A) A1, (B) A1, etc.
            // Must be exactly one letter
            moveMatch = trimmedLine.match(/^\(([A-Za-z])\)\s+(.+)$/i);
            if (moveMatch) {
                const letterStr = moveMatch[1];
                coordinatesStr = moveMatch[2];
                stone = new StoneNone(); // Use StoneNone when no color specified
                mark = new MarkLetter(letterStr.toUpperCase());
            } else {
                // This shouldn't happen if isApplicable is correct, but handle it anyway
                const errors = [...currentResult.errors, new ParseError(lineNumber, `Invalid move format: ${trimmedLine}`)];
                return new ParseResult(
                    currentResult.instructions,
                    currentResult.boardSize,
                    currentResult.coordinateSides,
                    errors,
                    currentResult.viewport,
                    currentResult.showHoshi,
                    currentResult.customHoshiPoints
                );
            }
        }
        
        // Parse all positions for this instruction
        const parseResult = this.parsePositions(coordinatesStr, lineNumber, currentResult.errors);
        if (parseResult.positions.length > 0) {
            return new ParseResult(
                [...currentResult.instructions, new Instruction(stone, mark, parseResult.positions)],
                currentResult.boardSize,
                currentResult.coordinateSides,
                parseResult.errors,
                currentResult.viewport,
                currentResult.showHoshi,
                currentResult.customHoshiPoints
            );
        } else {
            // If no positions but there were errors, update errors
            if (parseResult.errors.length > currentResult.errors.length) {
                return new ParseResult(
                    currentResult.instructions,
                    currentResult.boardSize,
                    currentResult.coordinateSides,
                    parseResult.errors,
                    currentResult.viewport,
                    currentResult.showHoshi,
                    currentResult.customHoshiPoints
                );
            }
            return currentResult;
        }
    }
    
    parsePositions(coordinatesStr: string, lineNumber: number, currentErrors: ParseError[]): { positions: Position[], errors: ParseError[] } {
        const positions: Position[] = [];
        let errors: ParseError[] = [...currentErrors];
        
        // Split by commas and process all parts
        const coords = coordinatesStr.split(',').map(coord => coord.trim());
        for (const coord of coords) {
            const result = this.parsePosition(coord, lineNumber, errors);
            errors = result.errors;
            if (result.position) {
                positions.push(result.position);
            }
        }
        
        return { positions, errors };
    }
    
    private parsePosition(coord: string, lineNumber: number, errors: ParseError[]): { position: Position | null, errors: ParseError[] } {
        // Check if it's an interval (contains dash)
        if (coord.includes('-')) {
            const parts = coord.split('-').map(c => c.trim());
            if (parts.length !== 2) {
                return { 
                    position: null, 
                    errors: [...errors, new ParseError(lineNumber, `Invalid interval format: ${coord}`)]
                };
            }
            const [startCoord, endCoord] = parts;
            const startCoords = parseCoordinate(startCoord);
            const endCoords = parseCoordinate(endCoord);
            
            if (startCoords && endCoords) {
                const startPos = new SinglePosition(startCoords.x, startCoords.y);
                const endPos = new SinglePosition(endCoords.x, endCoords.y);
                return { position: new IntervalPosition(startPos, endPos), errors };
            } else {
                const newErrors = [...errors];
                if (!startCoords) {
                    newErrors.push(new ParseError(lineNumber, `Invalid start coordinate: ${startCoord}`));
                }
                if (!endCoords) {
                    newErrors.push(new ParseError(lineNumber, `Invalid end coordinate: ${endCoord}`));
                }
                return { position: null, errors: newErrors };
            }
        } else {
            // Single position
            const coords = parseCoordinate(coord);
            if (coords) {
                return { position: new SinglePosition(coords.x, coords.y), errors };
            } else {
                return { 
                    position: null, 
                    errors: [...errors, new ParseError(lineNumber, `Invalid coordinate: ${coord}`)]
                };
            }
        }
    }
}

/**
 * Shape marks: `triangle D4`, `square C3, E5`, `circle A1-A3`, `cross G4`
 */
export class ShapeParser implements LineParser {
    private static readonly PATTERN = new RegExp(`^(${MARK_SHAPES.join('|')})\\s+(.+)$`, 'i');

    private readonly positionParser = new MoveParser();

    isApplicable(line: string): boolean {
        return ShapeParser.PATTERN.test(line.trim());
    }
    parse(line: string, lineNumber: number, currentResult: ParseResult): ParseResult {
        const trimmedLine = line.trim();
        const shapeMatch = trimmedLine.match(ShapeParser.PATTERN);
        if (!shapeMatch) {
            const errors = [...currentResult.errors, new ParseError(lineNumber, `Invalid mark format: ${trimmedLine}`)];
            return new ParseResult(currentResult.instructions, currentResult.boardSize, currentResult.coordinateSides, errors, currentResult.viewport, currentResult.showHoshi, currentResult.customHoshiPoints);
        }

        const shape = shapeMatch[1].toLowerCase() as MarkShape;
        const parseResult = this.positionParser.parsePositions(shapeMatch[2], lineNumber, currentResult.errors);
        const instructions = parseResult.positions.length > 0
            ? [...currentResult.instructions, new ShapeInstruction(shape, parseResult.positions)]
            : currentResult.instructions;

        return new ParseResult(
            instructions,
            currentResult.boardSize,
            currentResult.coordinateSides,
            parseResult.errors,
            currentResult.viewport,
            currentResult.showHoshi,
            currentResult.customHoshiPoints
        );
    }
}

export class HoshiParser implements LineParser {
    isApplicable(line: string): boolean {
        return line.trim().match(/^hoshi\s+.+/i) !== null;
    }
    parse(line: string, lineNumber: number, currentResult: ParseResult): ParseResult {
        const trimmedLine = line.trim();
        const hoshiMatch = trimmedLine.match(/^hoshi\s+(.+)$/i);
        if (!hoshiMatch) {
            const errors = [...currentResult.errors, new ParseError(lineNumber, `Invalid hoshi format: ${trimmedLine}`)];
            return new ParseResult(currentResult.instructions, currentResult.boardSize, currentResult.coordinateSides, errors, currentResult.viewport, currentResult.showHoshi, currentResult.customHoshiPoints);
        }

        const parsed = parseHoshiValue(hoshiMatch[1], currentResult.boardSize);
        if ('error' in parsed) {
            const errors = [...currentResult.errors, new ParseError(lineNumber, parsed.error)];
            return new ParseResult(currentResult.instructions, currentResult.boardSize, currentResult.coordinateSides, errors, currentResult.viewport, currentResult.showHoshi, currentResult.customHoshiPoints);
        }

        return new ParseResult(
            currentResult.instructions,
            currentResult.boardSize,
            currentResult.coordinateSides,
            currentResult.errors,
            currentResult.viewport,
            parsed.showHoshi,
            parsed.customHoshiPoints
        );
    }
}
