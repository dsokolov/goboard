# Changelog

## Unreleased

* #2 Edit by clicking: while a note is being edited, a click on a point of the rendered board cycles it through black stone, white stone and empty; Shift+click cycles in reverse order. The change is written back to the code block. Can be turned off in the settings
* #41 Shape marks: `triangle`, `square`, `circle` and `cross` lines mark points with △ □ ○ ✕, on stones and on empty points alike, e.g. `triangle D4, E5`
* #2 Marks menu: while a note is being edited, a right click on a point opens a menu to set a shape, the next free letter or the next number, or to remove the mark

## 1.1.0

* #16 Auto viewport: `viewport auto` crops the diagram to placed stones; empty board shows full grid
* #17 Custom hoshi: `hoshi` DSL supports on/off aliases and comma-separated coordinate lists for star points

## 1.0.0

* Initial stable release

## 0.10.0

* Code fixes to comply with Obsidian plugin repository guidelines

## 0.9.1

* Fixed mobile layout: coordinate toggles now display vertically on all devices

## 0.9.0

* Added support for coordinates display control: `coordinates <on, off, top, left, bottom, right>` parameter
* #4 Added plugin settings page with options for default board size, coordinate display, and hoshi marks
* #4 Improved error processing and display for invalid diagram syntax
* Updated documentation and images

## 0.8.0

* #9 Added support for move number marks on stones: `B(1)`, `W(2)`, etc.
* #14 Added support for letter marks: `B(A)`, `W(B)`, `(A)` for empty cells
* Automated translation and documentation image updates
* Parser refactoring and improvements

## 0.7.0

* #7 Added support for `viewport` attribute to display part of the board 

## 0.6.2

* Fixed Windows build
* Improved XMLSerializer security
* Reduced console output

## 0.6.1

* Updated build process for publication

## 0.6.0

* Improved mapper for stone placement
* Added support for interval stone placement
