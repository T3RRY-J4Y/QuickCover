# Quick Cover

The editable HTML, CSS, JavaScript, artwork, music code and fonts are in `dist/`. No package installation, server process, environment variables or database are needed.

## Deploy on Render

1. Extract the ZIP. Commit `dist/`, `render.yaml` and `README.md` at the root of your GitHub repository. Keep the folder structure intact.
2. In the Render Dashboard, select **New > Blueprint** and connect the repository.
3. Select the branch you uploaded to, review the static site and deploy. Open the resulting onrender.com URL.

For a manual setup, select **New > Static Site** instead. Leave the root directory blank, use `test -f dist/index.html` as the build command and `dist` as the publish directory. The command just checks the entry point.

## Preview locally

With Python 3 installed, run `python -m http.server 8000 --directory dist` from the extracted folder. Open http://localhost:8000 in your browser.

## Editing the game

- Edit the interface in `dist/index.html` and `dist/style.css`.
- Edit round timing, quizzes and clinic gameplay in `dist/game.js`.
- Change characters and style switching in `dist/walk.js` and `dist/styles.js`.
- Music and controls live in `dist/music.js` and `dist/controls.js`.
- Keep the Montserrat license in `dist/fonts/OFL.txt`.

Render documentation is available at https://render.com/docs/infrastructure-as-code and https://render.com/docs/static-sites.
