# GoBoard Usage Examples

Language:&nbsp;**English**&nbsp;•&nbsp;[Русский](../ru/examples.md)&nbsp;•&nbsp;[中文](../zh/examples.md)

## Creating an empty goban

To create an empty goban (Go board), simply create a code block in an Obsidian note, specifying `goboard` as the syntax, for example

<!-- goboard: empty-board-default -->
<pre>
```goboard
```
</pre>

![Empty goban diagram with default settings](/docs/images/empty-board-default-light.png#gh-light-mode-only)
![Empty goban diagram with default settings](/docs/images/empty-board-default-dark.png#gh-dark-mode-only)

## Board size

By default, the goban size is 19x19. To explicitly specify the size, use `size <height>x<width>`. For example:

<!-- goboard: empty-board-9x9 -->
<pre>
```goboard
size 9x9
```
</pre>

![Empty 9x9 goban diagram](/docs/images/empty-board-9x9-light.png#gh-light-mode-only)
![Empty 9x9 goban diagram](/docs/images/empty-board-9x9-dark.png#gh-dark-mode-only)

## Placing a single stone

To place a single stone, use `<B|W> <coordinate>`, where `B` is a black stone and `W` is a white stone. For example placing a black stone at san-san:

<!-- goboard: one-stone -->
<pre>
```goboard
size 9x9
B C3
```
</pre>

![Placing a single stone](/docs/images/one-stone-light.png#gh-light-mode-only)
![Placing a single stone](/docs/images/one-stone-dark.png#gh-dark-mode-only)

## Placing a group of stones

For brevity, you can place multiple stones in one line. Coordinates are written separated by commas (will create several separate stones or groups), by hyphens (will create a wall or dense rectangular group), or a combination of these methods. For example, let's place three black stones in a row, several separately, and arrange white stones in two rectangles.


<!-- goboard: group-of-stones -->
<pre>
```goboard
size 13x13
B C3-C5, C7, C9
W A9-B7,D8-E6
```
</pre>

![Placing a group of stones](/docs/images/group-of-stones-light.png#gh-light-mode-only)
![Placing a group of stones](/docs/images/group-of-stones-dark.png#gh-dark-mode-only)

## Move numbering

Each placed stone can be marked with a natural number: `<B|W>[(number)] <coordinate>`. For example placing at hoshi and attacking at san-san:

<!-- goboard: mark-numbers-two-stones -->
<pre>
```goboard
size 9x9
B(1) D4
W(2) C3
```
</pre>

![Move numbering on stones](/docs/images/mark-numbers-two-stones-light.png#gh-light-mode-only)
![Move numbering on stones](/docs/images/mark-numbers-two-stones-dark.png#gh-dark-mode-only)

## Letter marks

You can mark goban points (both with stones and without) with letters. The mark must be a single letter (A-Z) and is always displayed in uppercase. The following formats are supported:

- `(A) <coordinate>` — mark on an empty cell
- `B(A) <coordinate>` — black stone with a letter mark
- `W(B) <coordinate>` — white stone with a letter mark

Example:

<!-- goboard: mark-letter -->
<pre>
```goboard
size 9x9
B D4
(A) C3
(B) C7
(C) D3 
```
</pre>

![Letter marks](/docs/images/mark-letter-light.png#gh-light-mode-only)
![Letter marks](/docs/images/mark-letter-dark.png#gh-dark-mode-only)

## Shape marks

You can also mark goban points (both with stones and without) with shapes: `<triangle|square|circle|cross> <coordinate>` — a triangle, a square, a circle and a cross. Coordinates are written the same way as when placing stones: separated by commas, by hyphens, or a combination of these methods. The stone on a marked point stays unchanged. For example:

<!-- goboard: mark-shapes -->
<pre>
```goboard
size 9x9
B D4
W E4
triangle D4
square E4
circle D6
cross F6
```
</pre>

![Shape marks](/docs/images/mark-shapes-light.png#gh-light-mode-only)
![Shape marks](/docs/images/mark-shapes-dark.png#gh-dark-mode-only)

Only one mark is displayed on a point: if a point has both a shape and a letter or number, the mark that is written lower is displayed.

## Displaying coordinates

To control coordinate display, use the `coordinates <on, off, top, left, bottom, right>` parameter. For example:

<!-- goboard: coordinates-all -->
<pre>
```goboard
size 9x9
coordinates on
```
</pre>

![All coordinates are displayed](/docs/images/coordinates-all-light.png#gh-light-mode-only)
![All coordinates are displayed](/docs/images/coordinates-all-dark.png#gh-dark-mode-only)

<!-- goboard: coordinates-off -->
<pre>
```goboard
size 9x9
coordinates off
```
</pre>

![No coordinates are displayed](/docs/images/coordinates-off-light.png#gh-light-mode-only)
![No coordinates are displayed](/docs/images/coordinates-off-dark.png#gh-dark-mode-only)

<!-- goboard: coordinates-left-bottom -->
<pre>
```goboard
size 9x9
coordinates left, bottom
```
</pre>

![Coordinates only on the left and bottom](/docs/images/coordinates-left-bottom-light.png#gh-light-mode-only)
![Coordinates only on the left and bottom](/docs/images/coordinates-left-bottom-dark.png#gh-dark-mode-only)

If the `coordinates` value is not specified, coordinates will be displayed according to the default settings from the plugin settings.

## Displaying hoshi (star points)

To control star points (hoshi), use the `hoshi <on|off|coordinates>` parameter. Supported aliases: `on` / `yes` / `enabled` — standard layout for the board size; `off` / `no` / `disabled` / `none` / `false` — no hoshi; a comma- or space-separated list of coordinates — only the specified points. For example:

<!-- goboard: hoshi-on -->
<pre>
```goboard
size 9x9
hoshi on
```
</pre>

![Standard hoshi on a 9×9 board](/docs/images/hoshi-on-light.png#gh-light-mode-only)
![Standard hoshi on a 9×9 board](/docs/images/hoshi-on-dark.png#gh-dark-mode-only)

<!-- goboard: hoshi-off -->
<pre>
```goboard
size 9x9
hoshi off
```
</pre>

![Hoshi disabled](/docs/images/hoshi-off-light.png#gh-light-mode-only)
![Hoshi disabled](/docs/images/hoshi-off-dark.png#gh-dark-mode-only)

<!-- goboard: hoshi-custom -->
<pre>
```goboard
size 19x19
hoshi D4,E4,F4
```
</pre>

![Custom hoshi points](/docs/images/hoshi-custom-light.png#gh-light-mode-only)
![Custom hoshi points](/docs/images/hoshi-custom-dark.png#gh-dark-mode-only)

If the `hoshi` value is not specified, hoshi are displayed according to the default plugin settings.

## Viewport (visible area)

If you don't need to display the entire goban diagram (for example, only a small position in the corner is being considered), you can use the `viewport <coordinate1>-<coordinate2>` parameter:

<!-- goboard: viewport-two-stones -->
<pre>
```goboard
size 19x19
viewport A1-F5
B C4
W E3
```
</pre>

![Viewport (visible area)](/docs/images/viewport-two-stones-light.png#gh-light-mode-only)
![Viewport (visible area)](/docs/images/viewport-two-stones-dark.png#gh-dark-mode-only)

Automatic cropping to placed stones: `viewport auto`. The visible area fits the smallest rectangle that contains all black and white stones. If there are no stones, the full board is shown.

<!-- goboard: viewport-auto -->
<pre>
```goboard
size 9x9
viewport auto
B C4
W E3
```
</pre>

![Auto viewport](/docs/images/viewport-auto-light.png#gh-light-mode-only)
![Auto viewport](/docs/images/viewport-auto-dark.png#gh-dark-mode-only)

## Editing by clicking

You can change a diagram without editing the code by hand. While a note is being edited, clicking a goban point cycles it: black stone → white stone → empty. Clicking with `Shift` held cycles in reverse order, so the white stone is placed first.

Right-clicking a point opens the marks menu:

- triangle, square, circle or cross
- the next free letter
- the next number (only for a point with a stone)
- remove the mark

All changes are written to the `goboard` code block, and they can be undone like a regular text edit. In reading mode the diagram is not editable. Editing by clicking can be turned off in the plugin settings.
