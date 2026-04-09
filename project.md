# Project Status

## Done

- Hover panel implemented
- Pitch accent library integrated
- English translation library integrated
- Furigana injection implemented

## In Progress

- Styling overhaul
- UX improvements
- Bug fixes

## Planned

- Audio playback for words
  - Add a small play button at the end of the tooltip header row
  - Or trigger playback by pressing the kanji/word directly
  - Prefer native audio generation if available
- Cursor-triggered panel behavior
  - Hover/cursor interaction should reliably trigger the panel

## Backlog

- External reference links
  - Jisho
  - OJAD
  - Or similar resources
- Grammar-aware segmentation and parsing
  - Use a grammar model to improve tokenization and reading accuracy
- Example sentences
  - Pull from a suitable sentence library
- JLPT level badges
  - Tag each word with `N5` / `N4` / `N3` / `N2` / `N1`
  - Source from JMdict `misc` fields or a JLPT vocabulary list
  - Goal: let learners gauge difficulty instantly
- Kanji breakdown on click
  - Clicking a single kanji in the tooltip should show:
    - meaning
    - stroke count
    - radicals
    - on'yomi / kun'yomi
    - JLPT level
  - KANJIDIC2 data is available through Jamdict
