# Abenu — Engineering Portfolio

A personal portfolio for Abenezer Teshome (Abenu), an engineering student exploring software engineering, artificial intelligence, web development, and creative engineering.

## Run locally

```sh
npm install
npm run build:antigravity
npm start
```

Open [http://localhost:4173](http://localhost:4173). The portfolio is built from static HTML, CSS, and JavaScript, with React used for the interactive Antigravity canvas. The ten detail routes present learning interests and goals; they do not claim client work or professional achievements.

## Structure

- `index.html` contains the home, biography, learning interests, approach, and contact sections.
- `project-*.html` contains the individual learning-interest pages.
- `components/Antigravity.jsx` and `components/antigravity-page.jsx` render the animated background.
- `assets/img/me-dark-hero.jpg` is the profile image used on the home page.
- Browser-capture evidence is generated locally under `evidence/` and excluded from version control because HARs can contain session cookies and the archive is large.

The original page styling, transitions, interactive navigation, and animated effects remain part of the portfolio.
