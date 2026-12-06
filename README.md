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
- **Country flags:** [flag-icons](https://github.com/lipis/flag-icons) by Panayiotis Lipiridis, MIT license. See `flags/LICENSE-flag-icons.txt`.
- **Sub-region flags:** [region-flags](https://github.com/google/region-flags) by Google. The flags were downloaded from Wikipedia and are public domain or otherwise exempt from copyright, as listed in `flags/regions/LICENSE-region-flags.txt`. The two US flags sourced from Wikimedia Commons (South Dakota and Utah) are tagged public domain on their Commons pages.
- **Population figures:** 2023 total population from the [World Bank](https://data.worldbank.org/indicator/SP.POP.TOTL) (indicator SP.POP.TOTL), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Emblem tags, difficulty ratings and game code:** written for this project.
