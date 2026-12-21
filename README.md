# Monster Hunter Favorites

A grid for picking your favorite Monster Hunter monsters, one row per generation (a game and its expansion) and one column per monster class, or per element in the "By element" mode. Trophies hold your favorite of each row and column, and the categories below cover flagships, final bosses, subspecies, your favorite weapon and more. Switch between English and French names, then save your picks as an image.

Site: https://taruno645.github.io/mh-favorites/

Inspired by the [Ultimate Favorite Pokémon Picker](https://cajunavenger.github.io/).

## Sources

- Monster icons and classes: [The Monster Hunter Wiki](https://monsterhunterwiki.org/) (CC BY-SA) and the [Monster Hunter Wiki on Fandom](https://monsterhunter.fandom.com/).
- Elements and ailments: Monster Hunter Wiki on Fandom, main games only, with corrections by hand.
- French names: [Kiranico](https://kiranico.com/) and [Mogapédia](https://mogapedia.fandom.com/fr/).

Monster Hunter and its monsters belong to CAPCOM. This is a fan project with no link to CAPCOM.

## Files

- `index.html`, `app.js`: the page.
- `data.js`: monsters (names, classes, games, elements) and the layout of the icon sheets.
- `atlas/*.webp`: one icon sheet per game. `atlas/*.js` and `weapons/all.js` hold the same images as data URIs, used only to draw the downloadable image.
- `weapons/*.webp`: the 14 weapon icons.

Your picks stay in your browser (localStorage). Use "Copy my picks" and "Import" to move them to another browser.
