# Примеры использования GoBoard

Язык:&nbsp;[English](../en/examples.md)&nbsp;•&nbsp;**Русский**&nbsp;•&nbsp;[中文](../zh/examples.md)

## Создание пустого гобана

Для создания пустого гобана (поля для игры Го), достаточно в заметке Obsidian создать блок кода, указав в качестве синтаксиса `goboard`, например

<!-- goboard: empty-board-default -->
<pre>
```goboard
```
</pre>

![Диаграмма пустого гобана с настройками по умолчанию](/docs/images/empty-board-default-light.png#gh-light-mode-only)
![Диаграмма пустого гобана с настройками по умолчанию](/docs/images/empty-board-default-dark.png#gh-dark-mode-only)

## Размер гобана

По умолчанию размер гобана 19x19. Для явного указания размера используйте `size <высота>x<ширина>`. Например:

<!-- goboard: empty-board-9x9 -->
<pre>
```goboard
size 9x9
```
</pre>

![Диаграмма пустого гобана размером 9x9](/docs/images/empty-board-9x9-light.png#gh-light-mode-only)
![Диаграмма пустого гобана размером 9x9](/docs/images/empty-board-9x9-dark.png#gh-dark-mode-only)

## Постановка одного камня

Для постановки единичного камня используйте `<B|W> <координата>`, где `B` - чёрный камень, `W` - белый камень. Например постановка чёрного камня в сан-сан:

<!-- goboard: one-stone -->
<pre>
```goboard
size 9x9
B C3
```
</pre>

![Постановка одного камня](/docs/images/one-stone-light.png#gh-light-mode-only)
![Постановка одного камня](/docs/images/one-stone-dark.png#gh-dark-mode-only)

## Постановка группы камней

Для краткости записи можно одной строкой поставить сразу несколько камней. Координаты записываются через запятую (будет несколько отдельных камней или групп), через дефис (будет стена или плотная прямоугольная группа) либо комбинацией этих способов. Например, поставим три чёрных камня в ряд, несколько отдельно, а белые выложим двумя прямоугольниками.


<!-- goboard: group-of-stones -->
<pre>
```goboard
size 13x13
B C3-C5, C7, C9
W A9-B7,D8-E6
```
</pre>

![Постановка группы камней](/docs/images/group-of-stones-light.png#gh-light-mode-only)
![Постановка группы камней](/docs/images/group-of-stones-dark.png#gh-dark-mode-only)

## Нумерация постановок

Каждый поставленный камень можно отмечать натуральным числом: `<B|W>[(число)] <координата>`. Например постановка в хоси и атака в сан-сан:

<!-- goboard: mark-numbers-two-stones -->
<pre>
```goboard
size 9x9
B(1) D4
W(2) C3
```
</pre>

![Нумерация постановок камней](/docs/images/mark-numbers-two-stones-light.png#gh-light-mode-only)
![Нумерация постановок камней](/docs/images/mark-numbers-two-stones-dark.png#gh-dark-mode-only)

## Метки-буквы

Есть возможность отмечать пункты гобана (как с камнями, так и без) буквами. Метка должна быть одной буквой (A-Z) и всегда отображается заглавной. Поддерживаются следующие форматы:

- `(A) <координата>` — метка на пустой клетке
- `B(A) <координата>` — чёрный камень с буквенной меткой
- `W(B) <координата>` — белый камень с буквенной меткой

Пример:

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

![Метки-буквы](/docs/images/mark-letter-light.png#gh-light-mode-only)
![Метки-буквы](/docs/images/mark-letter-dark.png#gh-dark-mode-only)

## Метки-фигуры

Пункты гобана (как с камнями, так и без) можно отмечать и фигурами: `<triangle|square|circle|cross> <координата>` — треугольник, квадрат, круг и крест. Координаты записываются так же, как при постановке камней: через запятую, через дефис либо комбинацией этих способов. Камень на отмеченном пункте остаётся без изменений. Например:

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

![Метки-фигуры](/docs/images/mark-shapes-light.png#gh-light-mode-only)
![Метки-фигуры](/docs/images/mark-shapes-dark.png#gh-dark-mode-only)

На одном пункте отображается только одна метка: если на пункт поставлены и фигура, и буква или номер, то отображается та метка, которая записана ниже.

## Отображение координат (coordinates)

Для управления отображением координат используйте параметр `coordinates <on, off, top, left, bottom, right>`. Например:

<!-- goboard: coordinates-all -->
<pre>
```goboard
size 9x9
coordinates on
```
</pre>

![Отображаются все координаты](/docs/images/coordinates-all-light.png#gh-light-mode-only)
![Отображаются все координаты](/docs/images/coordinates-all-dark.png#gh-dark-mode-only)

<!-- goboard: coordinates-off -->
<pre>
```goboard
size 9x9
coordinates off
```
</pre>

![Никакие координаты не отображаются](/docs/images/coordinates-off-light.png#gh-light-mode-only)
![Никакие координаты не отображаются](/docs/images/coordinates-off-dark.png#gh-dark-mode-only)

<!-- goboard: coordinates-left-bottom -->
<pre>
```goboard
size 9x9
coordinates left, bottom
```
</pre>

![Координаты только слева и снизу](/docs/images/coordinates-left-bottom-light.png#gh-light-mode-only)
![Координаты только слева и снизу](/docs/images/coordinates-left-bottom-dark.png#gh-dark-mode-only)

Если значение `coordinates` не указано, то координаты будут отображаться согласно настройкам по умолчанию из настроек плагина.

## Отображение хоси (hoshi)

Для управления звёздными точками (хоси) используйте параметр `hoshi <on|off|координаты>`. Поддерживаются синонимы: `on` / `yes` / `enabled` — стандартная раскладка для размера доски; `off` / `no` / `disabled` / `none` / `false` — без хоси; список координат через запятую или пробел — только указанные точки. Например:

<!-- goboard: hoshi-on -->
<pre>
```goboard
size 9x9
hoshi on
```
</pre>

![Стандартные хоси на доске 9×9](/docs/images/hoshi-on-light.png#gh-light-mode-only)
![Стандартные хоси на доске 9×9](/docs/images/hoshi-on-dark.png#gh-dark-mode-only)

<!-- goboard: hoshi-off -->
<pre>
```goboard
size 9x9
hoshi off
```
</pre>

![Хоси отключены](/docs/images/hoshi-off-light.png#gh-light-mode-only)
![Хоси отключены](/docs/images/hoshi-off-dark.png#gh-dark-mode-only)

<!-- goboard: hoshi-custom -->
<pre>
```goboard
size 19x19
hoshi D4,E4,F4
```
</pre>

![Пользовательские хоси](/docs/images/hoshi-custom-light.png#gh-light-mode-only)
![Пользовательские хоси](/docs/images/hoshi-custom-dark.png#gh-dark-mode-only)

Если значение `hoshi` не указано, хоси отображаются согласно настройкам плагина по умолчанию.

## Область видимости (viewport)

Если нет необходимости отображать всю диаграмму гобана (например, рассматривается только небольшая позиция в углу), то можно использовать параметр `viewport <координата1>-<координата2>`:

<!-- goboard: viewport-two-stones -->
<pre>
```goboard
size 19x19
viewport A1-F5
B C4
W E3
```
</pre>

![Область видимости](/docs/images/viewport-two-stones-light.png#gh-light-mode-only)
![Область видимости](/docs/images/viewport-two-stones-dark.png#gh-dark-mode-only)

Автоматическая обрезка по размещённым камням: `viewport auto`. Область видимости подстраивается под минимальный прямоугольник, охватывающий все чёрные и белые камни. Если камней нет, отображается вся доска.

<!-- goboard: viewport-auto -->
<pre>
```goboard
size 9x9
viewport auto
B C4
W E3
```
</pre>

![Автообрезка viewport](/docs/images/viewport-auto-light.png#gh-light-mode-only)
![Автообрезка viewport](/docs/images/viewport-auto-dark.png#gh-dark-mode-only)

## Редактирование кликом

Диаграмму можно менять, не редактируя код вручную. В режиме редактирования заметки клик по пункту гобана переключает его по кругу: чёрный камень → белый камень → пусто. Клик с зажатым `Shift` переключает в обратном порядке, то есть первым ставится белый камень.

Правый клик по пункту открывает меню меток:

- треугольник, квадрат, круг или крест
- следующая свободная буква
- следующий номер (только для пункта с камнем)
- убрать метку

Все изменения записываются в блок кода `goboard`, и их можно отменить, как обычную правку текста. В режиме чтения диаграмма не редактируется. Редактирование кликом можно отключить в настройках плагина.
