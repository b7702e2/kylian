# Dr Kylian Presents Fun with Flags

A standalone flag game for kids, a tribute to The Big Bang Theory. Plain HTML, CSS and JS: no build step, no dependencies, no network needed.

## Run
Open `index.html` in a browser. To host it, serve the repo root (for example with GitHub Pages).

## Game modes
- **Countries:** flags of the world (199 countries and territories).
- **US, Canada & UK regions:** US states and DC, Canadian provinces and territories, and the nations of the UK (68 flags).

Pick a flag set, a level and the number of questions, then press Start.

## Structure
- `data/countries.js`: the country inventory (code, name, difficulty, population).
- `data/regions.js`: the sub-region inventory (code, name, parent country, difficulty).
- `flags/`: country flags, one SVG per country, named by ISO 3166-1 code.
- `flags/regions/`: sub-region flags, named by ISO 3166-2 code.
- `js/games/`: one file per game mode. Register new modes in `js/app.js`.

## Credits and licenses
- **This project's code and data:** MIT license, see `LICENSE`. The flags and population figures are not covered by it (see below).
- **Country flags:** [flag-icons](https://github.com/lipis/flag-icons) by Panayiotis Lipiridis, MIT license. See `flags/LICENSE-flag-icons.txt`.
- **Sub-region flags:** [region-flags](https://github.com/google/region-flags) by Google. The flags were downloaded from Wikipedia and are public domain or otherwise exempt from copyright, as listed in `flags/regions/LICENSE-region-flags.txt`. Two US flags came from Wikimedia Commons and are tagged public domain on their pages: [South Dakota](https://commons.wikimedia.org/wiki/File:Flag_of_South_Dakota.svg) and [Utah](https://commons.wikimedia.org/wiki/File:Flag_of_Utah.svg).
- **Region names and ISO 3166-2 codes:** taken from the ISO 3166-2 data tables in the region-flags repo, which come from the [ISO online browsing platform](https://www.iso.org/obp/ui/#search).
- **Country codes:** ISO 3166-1 alpha-2 codes, from the [ISO online browsing platform](https://www.iso.org/obp/ui/#search). Country names are common English short names.
- **Population figures:** 2023 total population from the [World Bank](https://data.worldbank.org/indicator/SP.POP.TOTL) (indicator SP.POP.TOTL), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Four entries have no figure in that data and are left empty.
- **Emblem tags, difficulty ratings and game code:** written for this project.

## Disclaimer
This is an unofficial fan project. It is not affiliated with or endorsed by The Big Bang Theory, its creators or its owners.
