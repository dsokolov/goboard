import { Color, MarkShape, PointContent, Position, ShapeInstruction, SinglePosition } from './models';
import { Parser } from './parser';
import { indexToLetter } from './utils';

/**
 * Editing of the diagram DSL in response to clicks on the rendered board.
 *
 * Everything here works on plain text lines and has no dependency on Obsidian,
 * so the behaviour can be covered by unit tests.
 */

/** Click cycle: empty → black → white → empty. */
const CYCLE: PointContent[] = [PointContent.Empty, PointContent.Black, PointContent.White];

/**
 * Returns the next state of a point in the click cycle.
 * `reverse` walks the same cycle backwards (empty → white → black → empty),
 * so a reversed step always undoes a forward step.
 */
export function nextContent(current: PointContent, reverse: boolean = false): PointContent {
    const index = CYCLE.indexOf(current);
    const step = reverse ? CYCLE.length - 1 : 1;
    return CYCLE[(index + step) % CYCLE.length];
}

/** What marks a point, as it is shown on the board: nothing, a text or a shape. */
export type PointMark =
    | { kind: 'none' }
    /** An upper-case letter or a number */
    | { kind: 'text'; text: string }
    | { kind: 'shape'; shape: MarkShape };

export type PointState = { content: PointContent; mark: PointMark };

export const NO_MARK: PointMark = { kind: 'none' };

type Rect = { x1: number; y1: number; x2: number; y2: number };

/** What an instruction puts on its points: a stone and/or a letter or number, or a shape. */
type Kind =
    | { kind: 'move'; content: PointContent; mark: string | null }
    | { kind: 'shape'; shape: MarkShape };

/** `B A1`, `W(2) A1, B2-C3`, `(A) A1` or `triangle A1` */
type InstructionLine = Kind & { indent: string; rects: Rect[] };

type Line = { raw: string; instruction: InstructionLine | null };

const parser = new Parser();

function toRect(position: Position): Rect {
    const start = position instanceof SinglePosition ? position : position.start;
    const end = position instanceof SinglePosition ? position : position.end;
    return {
        x1: Math.min(start.x, end.x),
        y1: Math.min(start.y, end.y),
        x2: Math.max(start.x, end.x),
        y2: Math.max(start.y, end.y),
    };
}

// The parser says what a line means, so the syntax is defined in one place only
function parseLine(raw: string): Line {
    const { instructions, errors } = parser.parse(raw);
    const parsed = instructions[0];
    if (!parsed || errors.length > 0) return { raw, instruction: null };

    const place = { indent: raw.slice(0, raw.search(/\S/)), rects: parsed.positions.map(toRect) };
    if (parsed instanceof ShapeInstruction) {
        return { raw, instruction: { kind: 'shape', shape: parsed.shape, ...place } };
    }
    const { stone, mark } = parsed;
    const content = stone.type === 'none'
        ? PointContent.Empty
        : stone.color === Color.Black ? PointContent.Black : PointContent.White;
    const text = mark.type === 'number' ? mark.n.toString() : mark.type === 'letter' ? mark.letter : null;
    return { raw, instruction: { kind: 'move', content, mark: text, ...place } };
}

function isNumber(mark: string): boolean {
    return /^\d+$/.test(mark);
}

function covers(rect: Rect, x: number, y: number): boolean {
    return x >= rect.x1 && x <= rect.x2 && y >= rect.y1 && y <= rect.y2;
}

function coversPoint(instruction: InstructionLine, x: number, y: number): boolean {
    return instruction.rects.some(rect => covers(rect, x, y));
}

function formatPoint(x: number, y: number): string {
    return `${indexToLetter(x)}${y + 1}`;
}

function formatRect(rect: Rect): string {
    const start = formatPoint(rect.x1, rect.y1);
    return rect.x1 === rect.x2 && rect.y1 === rect.y2 ? start : `${start}-${formatPoint(rect.x2, rect.y2)}`;
}

/** Cuts a single point out of an area; the rest is returned bottom to top, left to right. */
function splitRect(rect: Rect, x: number, y: number): Rect[] {
    const rest: Rect[] = [];
    if (y > rect.y1) rest.push({ x1: rect.x1, y1: rect.y1, x2: rect.x2, y2: y - 1 });
    if (x > rect.x1) rest.push({ x1: rect.x1, y1: y, x2: x - 1, y2: y });
    if (x < rect.x2) rest.push({ x1: x + 1, y1: y, x2: rect.x2, y2: y });
    if (y < rect.y2) rest.push({ x1: rect.x1, y1: y + 1, x2: rect.x2, y2: rect.y2 });
    return rest;
}

/** How the instruction starts: `B`, `W(12)`, `(A)` or `triangle`. Two kinds are the same if this is. */
function prefix(kind: Kind): string {
    if (kind.kind === 'shape') return kind.shape;
    const stone = kind.content === PointContent.Black ? 'B' : kind.content === PointContent.White ? 'W' : '';
    return kind.mark === null ? stone : `${stone}(${kind.mark})`;
}

function toLine(instruction: InstructionLine): Line {
    const raw = `${instruction.indent}${prefix(instruction)} ${instruction.rects.map(formatRect).join(', ')}`;
    return { raw, instruction };
}

/**
 * What the instructions say about a point. Stones and shapes are written in separate
 * instructions, so each of the two is tracked on its own; `visible` is what the board shows.
 */
type PointReading = {
    content: PointContent;
    /** Mark of the stone instruction in effect, even if a shape hides it */
    moveMark: string | null;
    /** Shape of the shape instruction in effect, even if a number or letter hides it */
    shape: MarkShape | null;
    visible: PointMark;
};

// Follows the mapper: later instructions override earlier ones. A stone with a mark of
// its own replaces a shape, a stone without one keeps it, and a shape replaces a text mark.
function read(lines: Line[], x: number, y: number): PointReading {
    let content = PointContent.Empty;
    let moveMark: string | null = null;
    let shape: MarkShape | null = null;
    let visible: PointMark = NO_MARK;

    for (const { instruction } of lines) {
        if (!instruction || !coversPoint(instruction, x, y)) continue;
        if (instruction.kind === 'move') {
            content = instruction.content;
            moveMark = instruction.mark;
            if (instruction.mark !== null) {
                visible = { kind: 'text', text: instruction.mark };
            } else if (visible.kind === 'text') {
                visible = NO_MARK;
            }
        } else {
            shape = instruction.shape;
            visible = { kind: 'shape', shape: instruction.shape };
        }
    }
    return { content, moveMark, shape, visible };
}

/**
 * Takes the point out of every instruction of one kind that covers it; intervals are split
 * around it. Returns the index a line stood at if it lost its only coordinate.
 */
function removePoint(lines: Line[], kind: Kind['kind'], x: number, y: number): { lines: Line[]; emptiedAt: number } {
    const result: Line[] = [];
    let emptiedAt = -1;
    for (const line of lines) {
        const instruction = line.instruction;
        if (!instruction || instruction.kind !== kind || !coversPoint(instruction, x, y)) {
            result.push(line);
            continue;
        }
        const rects: Rect[] = [];
        for (const rect of instruction.rects) {
            rects.push(...(covers(rect, x, y) ? splitRect(rect, x, y) : [rect]));
        }
        if (rects.length === 0) {
            emptiedAt = result.length;
        } else {
            result.push(toLine({ ...instruction, rects }));
        }
    }
    return { lines: result, emptiedAt };
}

/**
 * Adds the point to the last instruction of the wanted kind, or to a new line if there is none.
 * A line that just lost its only coordinate (`emptiedAt`) is replaced in place; otherwise stones
 * go after the last stone instruction and shapes after the last instruction of any kind.
 */
function addPoint(lines: Line[], x: number, y: number, wanted: Kind, emptiedAt: number): Line[] {
    const rect: Rect = { x1: x, y1: y, x2: x, y2: y };
    const result = [...lines];

    let same = -1;
    let lastMove = -1;
    let firstShape = -1;
    let lastInstruction = -1;
    let lastText = -1;
    // A shape has to stand below a number or letter on the same point, which would replace it
    let below = -1;
    result.forEach((line, index) => {
        if (line.raw.trim() !== '') lastText = index;
        const instruction = line.instruction;
        if (!instruction) return;
        lastInstruction = index;
        if (instruction.kind === 'move') lastMove = index;
        if (instruction.kind === 'shape' && firstShape < 0) firstShape = index;
        if (prefix(instruction) === prefix(wanted)) same = index;
        if (wanted.kind === 'shape' && instruction.kind === 'move' && instruction.mark !== null && coversPoint(instruction, x, y)) {
            same = -1;
            below = index;
        }
    });

    if (same >= 0) {
        const existing = result[same].instruction as InstructionLine;
        result[same] = toLine({ ...existing, rects: [...existing.rects, rect] });
        return result;
    }

    const indent = lastInstruction >= 0 ? (result[lastInstruction].instruction as InstructionLine).indent : '';
    let position: number;
    if (emptiedAt > below) {
        position = emptiedAt;
    } else if (wanted.kind === 'shape') {
        position = (lastInstruction >= 0 ? lastInstruction : lastText) + 1;
    } else if (lastMove >= 0) {
        position = lastMove + 1;
    } else {
        position = firstShape >= 0 ? firstShape : lastText + 1;
    }
    result.splice(position, 0, toLine({ ...wanted, indent, rects: [rect] }));
    return result;
}

/**
 * Makes the point look as described by `state`, changing as little text as possible:
 * only the instructions for what really changes (the stone, the shape or both) are rewritten,
 * and all other lines are returned exactly as they were.
 */
function write(lines: Line[], x: number, y: number, state: PointState): Line[] {
    const current = read(lines, x, y);

    let mark = state.mark;
    // The DSL has no number marks on empty points
    if (mark.kind === 'text' && state.content === PointContent.Empty && isNumber(mark.text)) {
        mark = NO_MARK;
    }
    const wantedText = mark.kind === 'text' ? mark.text : null;
    const wantedShape = mark.kind === 'shape' ? mark.shape : null;

    let result = lines;

    if (current.content !== state.content || current.moveMark !== wantedText) {
        const removed = removePoint(result, 'move', x, y);
        result = removed.lines;
        if (state.content !== PointContent.Empty || wantedText !== null) {
            result = addPoint(result, x, y, { kind: 'move', content: state.content, mark: wantedText }, removed.emptiedAt);
        }
    }

    if (wantedShape === null) {
        // Also a shape that a number or letter hides, or it would show up once that mark is gone
        if (current.shape !== null) result = removePoint(result, 'shape', x, y).lines;
        return result;
    }
    // Checked on the result so far: the shape may stand in the text and still not be shown,
    // because a number or letter written below it has replaced it
    const shown = read(result, x, y).visible;
    if (shown.kind !== 'shape' || shown.shape !== wantedShape) {
        const removed = removePoint(result, 'shape', x, y);
        result = addPoint(removed.lines, x, y, { kind: 'shape', shape: wantedShape }, removed.emptiedAt);
    }
    return result;
}

/** What the board shows on the point (x, y). */
export function readPoint(lines: string[], x: number, y: number): PointState {
    const reading = read(lines.map(parseLine), x, y);
    return { content: reading.content, mark: reading.visible };
}

/**
 * Advances the point (x, y) one step in the click cycle and returns the new lines.
 *
 * A mark on the point stays where it is while the stone changes. Only a number is dropped
 * when the stone is removed, because the DSL has no number marks on empty points.
 */
export function cyclePointInLines(lines: string[], x: number, y: number, reverse: boolean = false): string[] {
    const parsed = lines.map(parseLine);
    const current = read(parsed, x, y);
    const state: PointState = { content: nextContent(current.content, reverse), mark: current.visible };
    return write(parsed, x, y, state).map(line => line.raw);
}

/**
 * Sets, replaces or removes the mark on the point (x, y) and returns the new lines.
 * The stone on the point stays as it is.
 */
export function setMarkInLines(lines: string[], x: number, y: number, mark: PointMark): string[] {
    const parsed = lines.map(parseLine);
    const current = read(parsed, x, y);
    return write(parsed, x, y, { content: current.content, mark }).map(line => line.raw);
}

function usedMarks(lines: string[]): string[] {
    const marks: string[] = [];
    for (const { instruction } of lines.map(parseLine)) {
        if (instruction?.kind === 'move' && instruction.mark !== null) {
            marks.push(instruction.mark);
        }
    }
    return marks;
}

/** The first letter of the alphabet that is not used as a mark yet, or null if all are taken. */
export function nextLetter(lines: string[]): string | null {
    const used = new Set(usedMarks(lines));
    for (let code = 'A'.charCodeAt(0); code <= 'Z'.charCodeAt(0); code++) {
        const letter = String.fromCharCode(code);
        if (!used.has(letter)) return letter;
    }
    return null;
}

/** The number following the highest number mark in the diagram; 1 if there are none. */
export function nextNumber(lines: string[]): number {
    const numbers = usedMarks(lines).filter(isNumber).map(mark => parseInt(mark, 10));
    return numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
}

export type BlockLocation = {
    /** Index of the opening fence line */
    start: number;
    /** Index of the closing fence line */
    end: number;
    /** What precedes the fence on its line: indentation and/or blockquote markers */
    prefix: string;
};

// The fence may be indented (lists) or quoted (blockquotes, callouts)
const CONTAINER_PREFIX = /^(?:[ \t]|>)*/;
const OPENING_FENCE = /^((?:[ \t]|>)*)(`{3,}|~{3,})[ \t]*goboard(?:[ \t].*)?$/i;

function stripPrefix(line: string, prefix: string): string {
    if (line.startsWith(prefix)) return line.slice(prefix.length);
    // Lazy continuation: the line carries less of the prefix than the fence does
    const lead = (line.match(CONTAINER_PREFIX) as RegExpMatchArray)[0];
    return line.slice(Math.min(lead.length, prefix.length));
}

function normalize(lines: string[]): string {
    return lines.map(line => line.trim()).join('\n').trim();
}

function findClosingFence(lines: string[], from: number, fence: string): number {
    const closing = new RegExp(`^\\${fence[0]}{${fence.length},}[ \\t]*$`);
    for (let i = from; i < lines.length; i++) {
        if (closing.test(lines[i].replace(CONTAINER_PREFIX, ''))) return i;
    }
    return -1;
}

/**
 * Finds the `goboard` code block with the given source among the lines of a document section.
 * Usually the section is the block itself, but inside a callout or a list it is the whole
 * container, so the block is searched for and matched by its content.
 * Returns null if no block with this source is there — the text has changed since rendering.
 */
export function locateBlock(sectionLines: string[], source: string): BlockLocation | null {
    const wanted = normalize(source.split('\n'));
    for (let i = 0; i < sectionLines.length; i++) {
        const match = sectionLines[i].match(OPENING_FENCE);
        if (!match) continue;
        const end = findClosingFence(sectionLines, i + 1, match[2]);
        if (end < 0) continue;
        const prefix = match[1];
        const content = sectionLines.slice(i + 1, end).map(line => stripPrefix(line, prefix));
        if (normalize(content) === wanted) {
            return { start: i, end, prefix };
        }
        i = end;
    }
    return null;
}

export type SectionEdit = {
    /** First replaced line, as an index into the section lines */
    from: number;
    /** Line after the last replaced one; equal to `from` for a pure insertion */
    to: number;
    /** Lines to put in place of the replaced ones */
    insert: string[];
};

/**
 * Applies a change to the board that was rendered from `source` and computes the text change
 * for the document section it lives in. `change` receives the lines of the diagram and returns
 * the new ones. Returns null if the block cannot be found in the section.
 */
export function editSection(
    sectionLines: string[],
    source: string,
    change: (lines: string[]) => string[],
): SectionEdit | null {
    const block = locateBlock(sectionLines, source);
    if (!block) return null;

    const content = sectionLines.slice(block.start + 1, block.end).map(line => stripPrefix(line, block.prefix));
    const updated = change(content);

    // Narrow the change down to the lines that really differ
    const shorter = Math.min(content.length, updated.length);
    let head = 0;
    while (head < shorter && content[head] === updated[head]) head++;
    let tail = 0;
    while (tail < shorter - head && content[content.length - 1 - tail] === updated[updated.length - 1 - tail]) tail++;

    return {
        from: block.start + 1 + head,
        to: block.end - tail,
        insert: updated.slice(head, updated.length - tail).map(line => block.prefix + line),
    };
}
