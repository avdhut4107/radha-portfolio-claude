// Everything personal lives in this one file. Change a line here and the whole site follows.

export const profile = {
  first: 'Radha',
  last: 'Upadhye',
  roles: ['Engineering student', 'Web developer', 'Problem solver', 'Future UI/UX designer'],
  course: 'First-year engineering, Artificial Intelligence',
  // Add the college name here and it appears in the About section.
  college: '',
  intro: 'I’m a first-year engineering student in Artificial Intelligence. I build small web projects and I want to become a UI/UX designer.',
  status: 'Open to club projects and collaborations',
  email: 'radhasupadhye26@gmail.com',
  phone: '+91 88057 59432',
  phoneRaw: '918805759432',
  linkedin: 'https://www.linkedin.com/in/radha-upadhye-17482644b',
  // Add a GitHub username to show a live list of recent repositories under the projects.
  github: '',
  repo: 'https://github.com/avdhut4107/radha-upadhye-portfolio',
  resume: '/Radha-Upadhye-Resume.pdf'
}

// x, y: where the camera looks on the desk photo (0 to 1). zoom: how close it gets.
export const desk = [
  {
    id: 'now', label: 'The laptop', title: 'What I’m doing now', x: 0.3, y: 0.5, zoom: 0.75, pin: [0.26, 0.485],
    body: 'First-year engineering student in Artificial Intelligence. Outside lectures I practise HTML, CSS, JavaScript, React and Node.js by building things people can use.'
  },
  {
    id: 'school', label: 'The open book', title: 'Where I studied', x: 0.52, y: 0.69, zoom: 0.75, pin: [0.66, 0.69],
    body: 'I finished school at Jawahar Navodaya Vidyalaya (JNV).',
    marks: [{ value: 93.4, text: '93.40%', label: '10th standard' }, { value: 80, text: '80%', label: '12th standard' }]
  },
  {
    id: 'goal', label: 'The notebook', title: 'Where I’m heading', x: 0.76, y: 0.88, zoom: 0.7, pin: [0.82, 0.84],
    body: 'I want to become a UI/UX designer. My dream company is Google, and every project here is practice for that.'
  },
  {
    id: 'badminton', label: 'The bookmark', title: 'When the books close', x: 0.2, y: 0.83, zoom: 0.7, pin: [0.17, 0.83],
    body: 'I’m a national-level badminton player, and I’m in two clubs at college: GDG and the Drone Club.'
  }
]

export const projects = [
  {
    slug: 'rally-score', title: 'Rally Score',
    text: 'A badminton scoreboard that knows the real rules: 21 points, win by two, best of three games.',
    tech: ['HTML', 'CSS', 'JavaScript', 'UI/UX']
  },
  {
    slug: 'drone-route', title: 'Drone Route',
    text: 'Draw no-fly zones on a map and watch the A* algorithm search for the shortest safe path.',
    tech: ['React', 'JavaScript', 'DSA', 'HTML', 'CSS']
  },
  {
    slug: 'neuron', title: 'One Neuron',
    text: 'Place two kinds of dots and watch a single artificial neuron learn the line between them.',
    tech: ['React', 'JavaScript', 'HTML', 'CSS']
  },
  {
    slug: 'attendance', title: 'Can I Miss This One?',
    text: 'Tells you how many classes you can miss, or must attend, to stay above your attendance limit.',
    tech: ['HTML', 'CSS', 'JavaScript']
  },
  {
    slug: 'contrast-coach', title: 'Contrast Coach',
    text: 'Pick two colours and find out if people can read them. If they can’t, it suggests a fix.',
    tech: ['HTML', 'CSS', 'JavaScript', 'UI/UX']
  },
  {
    slug: 'quick-quiz', title: 'Quick Quiz',
    text: 'Five web and DSA questions. The answers stay on a small Node.js server, so nobody can peek.',
    tech: ['Node.js', 'JavaScript', 'HTML', 'CSS', 'DSA']
  }
]

export const filters = ['All', 'React', 'Node.js', 'DSA', 'UI/UX']

const skill = (name, shape, text, width = 1) => ({
  name, shape, text, width, uses: projects.filter((p) => p.tech.includes(name)).length
})
export const skills = [
  skill('HTML', 'html', 'The structure of every page, with real buttons, labels and headings.', 1.15),
  skill('CSS', 'css', 'Layout, colour and motion. The keyboard on this page is pure CSS 3D.'),
  skill('JavaScript', 'js', 'The logic behind every project, from badminton rules to path finding.', 1.6),
  skill('React', 'atom', 'For interfaces with many moving parts. This whole site is a React app.', 1.35),
  skill('Node.js', 'hexagon', 'A small server that runs this site and marks the quiz.', 1.35),
  skill('DSA', 'tree', 'Data structures and algorithms, like the A* search in Drone Route.', 1.05),
  skill('UI/UX', 'cursor', 'The one I’m building my career on: making things clear and easy to use.', 3.83)
]

export const beyond = [
  {
    id: 'badminton', shape: 'racket', kicker: 'Achievement', title: 'National-level badminton',
    text: 'I’ve played badminton at the national level. That’s why a shuttlecock opens and closes this site.',
    action: { label: 'Play a rally', href: '#home' }
  },
  {
    id: 'drone', shape: 'drone', kicker: 'College club', title: 'Drone Club',
    text: 'I’m a member of the Drone Club at my college. Flying safely starts with a good route, so I made a project about that.',
    action: { label: 'Open Drone Route', demo: 'drone-route' }
  },
  {
    id: 'gdg', shape: 'gdg', kicker: 'College club', title: 'GDG on campus',
    text: 'I’m part of GDG, the Google Developer Groups community at my college. Google is also my dream company.',
    action: { label: 'See my goals', href: '#desk-goal' }
  }
]

export const nav = [
  ['About', '#about'], ['Skills', '#skills'], ['Projects', '#projects'], ['Beyond class', '#beyond'], ['Contact', '#contact']
]
