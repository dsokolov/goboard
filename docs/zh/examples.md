# GoBoard 使用示例

语言:&nbsp;[English](../en/examples.md)&nbsp;•&nbsp;[Русский](../ru/examples.md)&nbsp;•&nbsp;**中文**

## 创建空棋盘

要创建空棋盘（围棋棋盘），只需在 Obsidian 笔记中创建一个代码块，指定 `goboard` 作为语法，例如

<!-- goboard: empty-board-default -->
<pre>
```goboard
```
</pre>

![使用默认设置的空棋盘图](/docs/images/empty-board-default-light.png#gh-light-mode-only)
![使用默认设置的空棋盘图](/docs/images/empty-board-default-dark.png#gh-dark-mode-only)

## 棋盘大小

默认情况下，棋盘大小为 19x19。要明确指定大小，请使用 `size <高度>x<宽度>`。例如：

<!-- goboard: empty-board-9x9 -->
<pre>
```goboard
size 9x9
```
</pre>

![9x9 空棋盘图](/docs/images/empty-board-9x9-light.png#gh-light-mode-only)
![9x9 空棋盘图](/docs/images/empty-board-9x9-dark.png#gh-dark-mode-only)

## 放置单个棋子

要放置单个棋子，请使用 `<B|W> <坐标>`，其中 `B` 是黑子，`W` 是白子。例如在三三位置放置黑子：

<!-- goboard: one-stone -->
<pre>
```goboard
size 9x9
B C3
```
</pre>

![放置单个棋子](/docs/images/one-stone-light.png#gh-light-mode-only)
![放置单个棋子](/docs/images/one-stone-dark.png#gh-dark-mode-only)

## 放置一组棋子

为了简洁，可以在一行中放置多个棋子。坐标用逗号分隔（将创建几个单独的棋子或组），用连字符分隔（将创建一堵墙或密集的矩形组），或这些方法的组合。例如，让我们在一行中放置三个黑子，几个单独放置，并将白子排列成两个矩形。

<!-- goboard: group-of-stones -->
<pre>
```goboard
size 13x13
B C3-C5, C7, C9
W A9-B7,D8-E6
```
</pre>

![放置一组棋子](/docs/images/group-of-stones-light.png#gh-light-mode-only)
![放置一组棋子](/docs/images/group-of-stones-dark.png#gh-dark-mode-only)

## 着法编号

每个放置的棋子都可以用自然数标记：`<B|W>[(数字)] <坐标>`。例如在星位放置，在三三攻击：

<!-- goboard: mark-numbers-two-stones -->
<pre>
```goboard
size 9x9
B(1) D4
W(2) C3
```
</pre>

![棋子上的着法编号](/docs/images/mark-numbers-two-stones-light.png#gh-light-mode-only)
![棋子上的着法编号](/docs/images/mark-numbers-two-stones-dark.png#gh-dark-mode-only)

## 字母标记

您可以用字母标记棋盘上的点（有棋子或没有棋子）。标记必须是单个字母（A-Z），并且始终以大写显示。支持以下格式：

- `(A) <坐标>` — 空单元格上的标记
- `B(A) <坐标>` — 带字母标记的黑子
- `W(B) <坐标>` — 带字母标记的白子

示例：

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

![字母标记](/docs/images/mark-letter-light.png#gh-light-mode-only)
![字母标记](/docs/images/mark-letter-dark.png#gh-dark-mode-only)

## 图形标记

您还可以用图形标记棋盘上的点（有棋子或没有棋子）：`<triangle|square|circle|cross> <坐标>` — 三角形、方形、圆形和叉号。坐标的写法与放置棋子时相同：用逗号分隔、用连字符分隔，或这些方法的组合。被标记点上的棋子保持不变。例如：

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

![图形标记](/docs/images/mark-shapes-light.png#gh-light-mode-only)
![图形标记](/docs/images/mark-shapes-dark.png#gh-dark-mode-only)

一个点上只显示一个标记：如果一个点上既有图形又有字母或数字，则显示写在下方的那个标记。

## 显示坐标

要控制坐标显示，请使用 `coordinates <on, off, top, left, bottom, right>` 参数。例如：

<!-- goboard: coordinates-all -->
<pre>
```goboard
size 9x9
coordinates on
```
</pre>

![显示所有坐标](/docs/images/coordinates-all-light.png#gh-light-mode-only)
![显示所有坐标](/docs/images/coordinates-all-dark.png#gh-dark-mode-only)

<!-- goboard: coordinates-off -->
<pre>
```goboard
size 9x9
coordinates off
```
</pre>

![不显示任何坐标](/docs/images/coordinates-off-light.png#gh-light-mode-only)
![不显示任何坐标](/docs/images/coordinates-off-dark.png#gh-dark-mode-only)

<!-- goboard: coordinates-left-bottom -->
<pre>
```goboard
size 9x9
coordinates left, bottom
```
</pre>

![仅在左侧和底部显示坐标](/docs/images/coordinates-left-bottom-light.png#gh-light-mode-only)
![仅在左侧和底部显示坐标](/docs/images/coordinates-left-bottom-dark.png#gh-dark-mode-only)

如果未指定 `coordinates` 值，坐标将根据插件设置中的默认设置显示。

## 显示星位（hoshi）

要控制星位（hoshi），请使用 `hoshi <on|off|坐标>` 参数。支持的别名：`on` / `yes` / `enabled` — 按棋盘尺寸的标准星位；`off` / `no` / `disabled` / `none` / `false` — 不显示星位；以逗号或空格分隔的坐标列表 — 仅显示指定点。例如：

<!-- goboard: hoshi-on -->
<pre>
```goboard
size 9x9
hoshi on
```
</pre>

![9×9 棋盘上的标准星位](/docs/images/hoshi-on-light.png#gh-light-mode-only)
![9×9 棋盘上的标准星位](/docs/images/hoshi-on-dark.png#gh-dark-mode-only)

<!-- goboard: hoshi-off -->
<pre>
```goboard
size 9x9
hoshi off
```
</pre>

![星位已关闭](/docs/images/hoshi-off-light.png#gh-light-mode-only)
![星位已关闭](/docs/images/hoshi-off-dark.png#gh-dark-mode-only)

<!-- goboard: hoshi-custom -->
<pre>
```goboard
size 19x19
hoshi D4,E4,F4
```
</pre>

![自定义星位](/docs/images/hoshi-custom-light.png#gh-light-mode-only)
![自定义星位](/docs/images/hoshi-custom-dark.png#gh-dark-mode-only)

如果未指定 `hoshi` 值，星位将根据插件的默认设置显示。

## 视口（可见区域）

如果不需要显示整个棋盘图（例如，只考虑角落中的小位置），可以使用 `viewport <坐标1>-<坐标2>` 参数：

<!-- goboard: viewport-two-stones -->
<pre>
```goboard
size 19x19
viewport A1-F5
B C4
W E3
```
</pre>

![视口（可见区域）](/docs/images/viewport-two-stones-light.png#gh-light-mode-only)
![视口（可见区域）](/docs/images/viewport-two-stones-dark.png#gh-dark-mode-only)

按已放置棋子自动裁剪：`viewport auto`。可见区域适配包含所有黑白棋子的最小矩形。若无棋子，则显示整个棋盘。

<!-- goboard: viewport-auto -->
<pre>
```goboard
size 9x9
viewport auto
B C4
W E3
```
</pre>

![自动视口](/docs/images/viewport-auto-light.png#gh-light-mode-only)
![自动视口](/docs/images/viewport-auto-dark.png#gh-dark-mode-only)

## 点击编辑

无需手动编辑代码即可修改棋盘图。在笔记的编辑模式下，点击棋盘上的点会循环切换：黑子 → 白子 → 空。按住 `Shift` 点击则按相反顺序切换，即先放置白子。

右键点击某个点会打开标记菜单：

- 三角形、方形、圆形或叉号
- 下一个可用的字母
- 下一个数字（仅适用于有棋子的点）
- 移除标记

所有更改都会写入 `goboard` 代码块，并且可以像普通文本编辑一样撤销。在阅读模式下，棋盘图不可编辑。可以在插件设置中关闭点击编辑。
