import { useEffect, useRef } from 'react'
import { ExternalLink, X } from 'lucide-react'

/** Runs a project inside a window that swings open in 3D. */
export default function Demo({ project, theme, onClose }) {
  const box = useRef(null)
  useEffect(() => {
    const d = box.current
    if (project && !d.open) d.showModal()
    if (!project && d.open) d.close()
  }, [project])
  const url = project && `/projects/${project.slug}/?theme=${theme}`
  return (
    <dialog ref={box} className="demo" onClose={onClose} onClick={(e) => e.target === box.current && onClose()} aria-label={project ? `${project.title} demo` : 'Project demo'}>
      {project && (
        <div className="demo-window">
          <div className="demo-bar">
            <h2>{project.title}</h2>
            <a className="icon-btn" href={url} target="_blank" rel="noreferrer" aria-label="Open in a new tab"><ExternalLink size={19} aria-hidden="true" /></a>
            <button className="icon-btn" onClick={onClose} aria-label="Close demo" autoFocus><X size={22} aria-hidden="true" /></button>
          </div>
          <iframe src={url} title={project.title} onLoad={(e) => {
            e.currentTarget.contentWindow.addEventListener('keydown', (k) => k.key === 'Escape' && onClose())
          }} />
        </div>
      )}
    </dialog>
  )
}
