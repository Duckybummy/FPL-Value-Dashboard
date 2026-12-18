# FPL fair-price dashboard

A public website that compares each Fantasy Premier League player's FPL price with a model-based **fair price**. The model projects points over the next six gameweeks from minutes, xG and xA, fixtures, clean-sheet odds, defensive contributions, saves and bonus. It then converts those points to £m using a value-over-replacement formula. The site covers the live 2026/27 season and two past seasons for backtesting.

- `index.html`, `dash-shim.js` and `d3.min.js` make up the static site, with no build step.
- `data/` holds the model outputs, refreshed automatically after each gameweek.

Sources: Fantasy Premier League data via [FPL-Elo-Insights](https://github.com/olbauday/FPL-Elo-Insights) and the [vaastav FPL data mirror](https://github.com/vaastav/Fantasy-Premier-League). Not affiliated with the Premier League or FPL.
