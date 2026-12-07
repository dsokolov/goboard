import { Editor, EditorPosition, MarkdownPostProcessorContext, MarkdownView, Menu, Notice, Plugin } from 'obsidian';
import { Renderer } from './renderer';
import { BoardLayout, hitTestBoard } from './layout';
import { cyclePointInLines, editSection, nextLetter, nextNumber, NO_MARK, PointMark, readPoint, setMarkInLines } from './sourceEditor';
import { createRenderParams, ParseError, COORDINATE_SIDES, MARK_SHAPES, MarkShape, PointContent } from './models';
import { Parser } from './parser';
import { Mapper } from './mapper';
import { GoBoardPluginSettings, DEFAULT_SETTINGS, GoBoardSettingTab } from './settings';
import { initI18n, t } from './i18n';

type RenderResult = {
	svg: SVGSVGElement | null;
	layout: BoardLayout | null;
	parseErrors: ParseError[];
	exceptionError: string | null;
};

// The editor's CodeMirror view is not part of the typed API
type EditorWithCodeMirror = Editor & {
	cm?: {
		posAtDOM(node: Node): number;
		dispatch?(spec: { changes: { from: number; to: number; insert: string } }): void;
	};
};

// Lucide icons for the shapes in the marks menu
const SHAPE_ICONS: Record<MarkShape, string> = { triangle: 'triangle', square: 'square', circle: 'circle', cross: 'x' };

export default class GoBoardPlugin extends Plugin {

	private parser!: Parser;
	private mapper!: Mapper;
	private renderer!: Renderer;
	settings: GoBoardPluginSettings = DEFAULT_SETTINGS;

	async onload() {
		// Initialize i18n first (same approach as Tasks plugin)
		await initI18n(this.app);
		
		await this.loadSettings();

		this.parser = new Parser();
		this.mapper = new Mapper();
		this.renderer = new Renderer();
		
		this.addSettingTab(new GoBoardSettingTab(this.app, this));
		
		this.registerMarkdownCodeBlockProcessor('goboard', (source, el, ctx) => {
			const result = this.renderBoard(source, this.settings);
			
			// Отображаем доску, если она есть
			if (result.svg) {
				const boardContainer = activeDocument.createElement('div');
				boardContainer.classList.add('go-board-container');
				boardContainer.setAttribute('data-source', source);
				boardContainer.appendChild(result.svg);
				el.appendChild(boardContainer);

				if (result.layout) {
					this.enableClickEditing(result.svg, result.layout, source, el, ctx);
				}
			}
			
			// Отображаем ошибки парсинга, если они есть
			if (result.parseErrors.length > 0) {
				result.parseErrors.forEach(error => {
					const errorBlock = activeDocument.createElement('div');
					errorBlock.classList.add('go-board-error');
					errorBlock.textContent = t('errors.parseError', { line: error.line, message: error.message });
					el.appendChild(errorBlock);
				});
			}
			
			// Отображаем ошибку исключения, если она есть
			if (result.exceptionError) {
				const errorBlock = activeDocument.createElement('div');
				errorBlock.classList.add('go-board-error');
				errorBlock.textContent = t('errors.renderingError', { message: result.exceptionError });
				el.appendChild(errorBlock);
			}
		});
	}

	/**
	 * Makes a rendered board editable while its note is being edited: a click on a point
	 * cycles it through empty → black → white, Shift+click walks the same cycle backwards,
	 * and a right click opens a menu with the marks for the point.
	 * In reading view the board stays a plain picture, and clicks outside the grid
	 * keep their usual meaning.
	 */
	private enableClickEditing(
		svg: SVGSVGElement,
		layout: BoardLayout,
		source: string,
		el: HTMLElement,
		ctx: MarkdownPostProcessorContext,
	): void {
		if (!this.settings.clickToEdit) {
			return;
		}
		svg.classList.add('go-board-editable');

		// The point under the mouse and the editor to change it in, if the board can be edited
		const targetAt = (evt: MouseEvent): { x: number; y: number; editor: Editor } | null => {
			const editor = this.settings.clickToEdit ? this.findEditor(el, ctx) : null;
			const matrix = svg.getScreenCTM();
			if (!editor || !matrix) return null;
			const position = new DOMPoint(evt.clientX, evt.clientY).matrixTransform(matrix.inverse());
			const point = hitTestBoard(layout, position.x, position.y);
			return point && { ...point, editor };
		};
		const isPlainClick = (evt: MouseEvent): boolean =>
			evt.button === 0 && !evt.ctrlKey && !evt.metaKey && !evt.altKey;

		// In Live Preview a mouse press on a rendered block moves the cursor into it,
		// which swaps the board for its source. Keep the board when a point is pressed.
		svg.addEventListener('mousedown', evt => {
			if ((isPlainClick(evt) || evt.button === 2) && targetAt(evt)) {
				evt.preventDefault();
			}
		});

		svg.addEventListener('click', evt => {
			const target = isPlainClick(evt) ? targetAt(evt) : null;
			if (!target) return;
			evt.preventDefault();
			evt.stopPropagation();
			this.editBoard(target.editor, el, ctx, source, lines => cyclePointInLines(lines, target.x, target.y, evt.shiftKey));
		});

		svg.addEventListener('contextmenu', evt => {
			const target = targetAt(evt);
			if (!target) return;
			evt.preventDefault();
			evt.stopPropagation();
			this.showMarkMenu(evt, source, target.x, target.y, change => this.editBoard(target.editor, el, ctx, source, change));
		});
	}

	/**
	 * Opens the menu with the marks for the point (x, y): shapes, the next free letter,
	 * the next number and removing the mark. The stone on the point is not touched.
	 */
	private showMarkMenu(
		evt: MouseEvent,
		source: string,
		x: number,
		y: number,
		apply: (change: (lines: string[]) => string[]) => void,
	): void {
		const sourceLines = source.split('\n');
		const state = readPoint(sourceLines, x, y);
		const menu = new Menu();
		const addItem = (title: string, icon: string, mark: PointMark, checked: boolean | null = null): void => {
			menu.addItem(item => item
				.setTitle(title)
				.setIcon(icon)
				.setChecked(checked)
				.onClick(() => apply(lines => setMarkInLines(lines, x, y, mark))));
		};

		for (const shape of MARK_SHAPES) {
			const active = state.mark.kind === 'shape' && state.mark.shape === shape;
			// Choosing the shape that is already there takes it away again
			addItem(t(`marks.${shape}`), SHAPE_ICONS[shape], active ? NO_MARK : { kind: 'shape', shape }, active);
		}
		menu.addSeparator();
		const letter = nextLetter(sourceLines);
		if (letter !== null) {
			addItem(t('marks.letter', { letter }), 'type', { kind: 'text', text: letter });
		}
		// The diagram syntax has numbers on stones only
		if (state.content !== PointContent.Empty) {
			const number = nextNumber(sourceLines).toString();
			addItem(t('marks.number', { number }), 'hash', { kind: 'text', text: number });
		}
		if (state.mark.kind !== 'none') {
			menu.addSeparator();
			addItem(t('marks.remove'), 'eraser', NO_MARK);
		}
		menu.showAtMouseEvent(evt);
	}

	/**
	 * Applies a change to the diagram the board was rendered from and writes it back into
	 * the note. `change` receives the lines of the diagram and returns the new ones.
	 * The change goes through the editor, so it can be undone.
	 */
	private editBoard(
		editor: Editor,
		el: HTMLElement,
		ctx: MarkdownPostProcessorContext,
		source: string,
		change: (lines: string[]) => string[],
	): void {
		const lastLine = editor.lineCount() - 1;

		// Where to look for the block: the section reported by Obsidian and, as a fallback,
		// the lines around the place the board occupies in the editor. Inside a callout
		// Live Preview renders the content separately and the section is not usable.
		const ranges: [number, number][] = [];
		const section = ctx.getSectionInfo(el);
		if (section) {
			ranges.push([section.lineStart, Math.min(section.lineEnd, lastLine)]);
		}
		const around = this.linesAroundElement(editor, el);
		if (around) {
			ranges.push(around);
		}

		for (const [start, end] of ranges) {
			const lines = Array.from({ length: end - start + 1 }, (_, index) => editor.getLine(start + index));
			const edit = editSection(lines, source, change);
			if (!edit) continue;
			if (edit.from < edit.to || edit.insert.length > 0) {
				this.replaceLines(editor, start + edit.from, start + edit.to, edit.insert);
			}
			return;
		}
		new Notice(t('errors.sourceNotFound'));
	}

	/**
	 * Replaces the lines from `from` up to (not including) `to` with the given ones;
	 * with `from` equal to `to` the lines are inserted before that line.
	 * The line `to` always exists: at the latest it is the closing fence of the block.
	 */
	private replaceLines(editor: Editor, from: number, to: number, insert: string[]): void {
		const start: EditorPosition = { line: from, ch: 0 };
		const end: EditorPosition = { line: to, ch: 0 };
		const text = insert.map(line => line + '\n').join('');

		// Editor.replaceRange scrolls the cursor into view, so the note would jump to wherever
		// the cursor happens to be with every click. The change is made at the board,
		// not at the cursor, and must leave the view where it is.
		const codeMirror = (editor as EditorWithCodeMirror).cm;
		if (typeof codeMirror?.dispatch === 'function') {
			codeMirror.dispatch({
				changes: { from: editor.posToOffset(start), to: editor.posToOffset(end), insert: text },
			});
		} else {
			editor.replaceRange(text, start, end);
		}
	}

	/**
	 * Returns the editor of the note the board belongs to, or null when the board is not
	 * being edited: in reading view, inside an embedded note or in a hover preview.
	 */
	private findEditor(el: HTMLElement, ctx: MarkdownPostProcessorContext): Editor | null {
		for (const leaf of this.app.workspace.getLeavesOfType('markdown')) {
			const view = leaf.view;
			if (view instanceof MarkdownView && view.containerEl.contains(el)) {
				return view.getMode() === 'source' && view.file?.path === ctx.sourcePath ? view.editor : null;
			}
		}
		return null;
	}

	/**
	 * Finds the editor lines that belong to the widget the element is rendered in:
	 * the whole blockquote or callout around it, or everything from its position on.
	 */
	private linesAroundElement(editor: Editor, el: HTMLElement): [number, number] | null {
		const codeMirror = (editor as EditorWithCodeMirror).cm;
		if (!codeMirror) return null;

		let line: number;
		try {
			line = editor.offsetToPos(codeMirror.posAtDOM(el)).line;
		} catch {
			return null;
		}

		const lastLine = editor.lineCount() - 1;
		const isQuoted = (n: number): boolean => /^\s*>/.test(editor.getLine(n));
		if (!isQuoted(line)) {
			return [line, lastLine];
		}
		let start = line;
		let end = line;
		while (start > 0 && isQuoted(start - 1)) start--;
		while (end < lastLine && isQuoted(end + 1)) end++;
		return [start, end];
	}

	async loadSettings() {
		try {
			const loadedData = await this.loadData() as Partial<GoBoardPluginSettings> | null;
			this.settings = Object.assign({}, DEFAULT_SETTINGS, loadedData);
			
			// Миграция: конвертируем старое поле showCoordinates в coordinateSides
			if (loadedData && loadedData.showCoordinates !== undefined && typeof loadedData.showCoordinates === 'boolean') {
				if (!this.settings.coordinateSides || !Array.isArray(this.settings.coordinateSides) || this.settings.coordinateSides.length === 0) {
					this.settings.coordinateSides = loadedData.showCoordinates
						? [COORDINATE_SIDES.TOP, COORDINATE_SIDES.BOTTOM, COORDINATE_SIDES.LEFT, COORDINATE_SIDES.RIGHT]
						: [];
					// Удаляем старое поле после миграции
					delete this.settings.showCoordinates;
					// Сохраняем мигрированные настройки
					await this.saveSettings();
				}
			}
			
			// Убеждаемся, что coordinateSides всегда определен и является валидным массивом
			if (!this.settings.coordinateSides || !Array.isArray(this.settings.coordinateSides)) {
				this.settings.coordinateSides = [COORDINATE_SIDES.TOP, COORDINATE_SIDES.BOTTOM, COORDINATE_SIDES.LEFT, COORDINATE_SIDES.RIGHT];
			}
			
			// Валидация: проверяем, что все значения в массиве являются валидными сторонами
			const validSides: string[] = [COORDINATE_SIDES.TOP, COORDINATE_SIDES.BOTTOM, COORDINATE_SIDES.LEFT, COORDINATE_SIDES.RIGHT];
			this.settings.coordinateSides = this.settings.coordinateSides.filter((side: string) => validSides.includes(side));
			
			// Если после фильтрации массив пуст, используем значения по умолчанию
			if (this.settings.coordinateSides.length === 0) {
				this.settings.coordinateSides = [COORDINATE_SIDES.TOP, COORDINATE_SIDES.BOTTOM, COORDINATE_SIDES.LEFT, COORDINATE_SIDES.RIGHT];
			}
		} catch (error) {
			console.error('Failed to load GoBoard settings, using defaults:', error);
			this.settings = Object.assign({}, DEFAULT_SETTINGS);
		}
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	renderBoard(source: string, settings: GoBoardPluginSettings = DEFAULT_SETTINGS): RenderResult {
		const parseResult = this.parser.parse(source, settings);
		
		// Если есть ошибки парсинга, возвращаем их
		if (parseResult.errors.length > 0) {
			console.error('Go Board parse errors:', parseResult.errors.map(e => `Line ${e.line}: ${e.message}`).join('; '));
			return {
				svg: null,
				layout: null,
				parseErrors: parseResult.errors,
				exceptionError: null
			};
		}
		
		try {
			const board = this.mapper.map(parseResult);
			const renderParams = createRenderParams();
			const { svg, layout } = this.renderer.renderWithLayout(board, renderParams);
			return {
				svg,
				layout,
				parseErrors: [],
				exceptionError: null
			};
		} catch (error) {
			console.error('Go Board rendering error:', error);
			const errorMessage = error instanceof Error ? error.message : String(error);
			return {
				svg: null,
				layout: null,
				parseErrors: [],
				exceptionError: errorMessage
			};
		}
	}

}
