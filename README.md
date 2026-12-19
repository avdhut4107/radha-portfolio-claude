# Radha Upadhye's portfolio

A 3D portfolio for a first-year Artificial Intelligence engineering student.
One swarm of 3,600 beads builds every object on the page: a shuttlecock, skill symbols, a racket, a drone and a brain.

**Live site: https://radha-upadhye-portfolio-production.up.railway.app**

## Run it

```
npm install
npm run dev      # http://localhost:5173
npm test         # checks the projects and the server (run npm run build first)
npm run build
npm start        # the finished site on http://localhost:3000
```

## Where things are

| Path | What it holds |
| --- | --- |
| `src/data.js` | All personal details, skills, projects and clubs. Edit this to change the site. |
| `src/three/shapes.js` | How the beads arrange themselves into each object |
| `src/three/scene.js` | The 3D scene, the rally game and the link between page and canvas |
| `src/components/` | One file for each section |
| `projects/` | Six mini-projects, each with its own page |
| `server/` | A small Node.js server with the quiz API |
| `resume/resume.html` | Source of the resume PDF. Print it to PDF and save it in `public/`. |

## Going live

The site runs on Railway. Every push to `main` is built with `npm run build`, started with `npm start` and goes live by itself.
If the web address changes, update it here and in `index.html`.

## Mini-projects

- **Drone Route**: A* path finding around no-fly zones (React)
- **Rally Score**: badminton scoreboard with the real rules (HTML, CSS, JavaScript)
- **One Neuron**: a single neuron that learns to separate dots (React)
- **Can I Miss This One?**: attendance planner (HTML, CSS, JavaScript)
- **Contrast Coach**: colour contrast checker that suggests a fix (HTML, CSS, JavaScript)
- **Quick Quiz**: web and DSA quiz marked by the server (Node.js)

Built with React, Three.js, Vite and Node.js.
