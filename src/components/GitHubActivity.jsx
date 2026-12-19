import { useEffect, useState } from 'react'

const day = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

/** Live list of recently updated public repositories. Shows nothing if GitHub can't be reached. */
export default function GitHubActivity({ user }) {
  const [repos, setRepos] = useState([])
  useEffect(() => {
    const stop = new AbortController()
    fetch(`https://api.github.com/users/${encodeURIComponent(user)}/repos?sort=pushed&per_page=4`, { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then(setRepos)
      .catch(() => {})
    return () => stop.abort()
  }, [user])
  if (!repos.length) return null
  return (
    <div className="wrap github">
      <h3>Latest on <a href={`https://github.com/${user}`} target="_blank" rel="noreferrer">GitHub</a></h3>
      <ul>
        {repos.map((r) => (
          <li key={r.id}><a href={r.html_url} target="_blank" rel="noreferrer"><b>{r.name}</b><span>{r.language || 'Code'}, updated {day(r.pushed_at)}</span></a></li>
        ))}
      </ul>
    </div>
  )
}
