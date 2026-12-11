import { useEffect, useId, useRef, useState } from 'react'

export function Loading() {
  return (
    <p className="loading" role="status">
      Loading…
    </p>
  )
}

export function ErrorNote({ error, onRetry }) {
  if (!error) return null
  return (
    <div className="error-note" role="alert">
      <span>{error.message}</span>
      {onRetry && (
        <button type="button" className="btn small" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}

/** A labelled input. Pass `options` for a select or `multiline` for a textarea. */
export function Field({ label, hint, error, options, placeholder, multiline, wide, ...input }) {
  const id = useId()
  const noteId = `${id}-note`
  const shared = {
    ...input,
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error || hint ? noteId : undefined,
  }
  return (
    <div className={`field${wide ? ' wide' : ''}`}>
      <label htmlFor={id}>
        {label}
        {input.required && <span aria-hidden="true"> *</span>}
      </label>
      {options ? (
        <select {...shared}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {(Array.isArray(options) ? options : Object.entries(options)).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      ) : multiline ? (
        <textarea rows="3" {...shared} />
      ) : (
        <input {...shared} />
      )}
      {(error || hint) && (
        <p id={noteId} className={error ? 'field-error' : 'hint'}>
          {error || hint}
        </p>
      )}
    </div>
  )
}

/** Search box that waits for a pause in typing before updating the list. */
export function SearchBox({ value, onChange, label }) {
  const [text, setText] = useState(value)
  const sent = useRef(value)

  // Value changed from outside (e.g. a menu link cleared the filters): follow it.
  useEffect(() => {
    if (value !== sent.current) {
      sent.current = value
      setText(value)
    }
  }, [value])

  useEffect(() => {
    if (text.trim() === sent.current) return
    const timer = setTimeout(() => {
      sent.current = text.trim()
      onChange(sent.current)
    }, 300)
    return () => clearTimeout(timer)
  }, [text, onChange])

  return (
    <input
      type="search"
      className="search"
      aria-label={label}
      placeholder={label}
      value={text}
      onChange={(e) => setText(e.target.value)}
    />
  )
}

export function FilterSelect({ label, options, value, onChange }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}: all</option>
      {Object.entries(options).map(([v, text]) => (
        <option key={v} value={v}>
          {text}
        </option>
      ))}
    </select>
  )
}

export function Badge({ value, labels }) {
  return <span className={`badge ${value}`}>{labels[value] ?? value}</span>
}

export function Plate({ number }) {
  return number ? <span className="plate">{number}</span> : <span className="plate none">Unregistered</span>
}

export function Pagination({ count, page, onPage, pageSize = 10 }) {
  const pages = Math.ceil(count / pageSize)
  if (pages <= 1) return null
  return (
    <nav className="pagination" aria-label="Pages">
      <button type="button" className="btn small" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </button>
      <span>
        Page {page} of {pages}
      </span>
      <button type="button" className="btn small" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </button>
    </nav>
  )
}

export function Modal({ title, onClose, children }) {
  const ref = useRef(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <header className="modal-head">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="btn small" onClick={onClose}>
          Close
        </button>
      </header>
      {children}
    </dialog>
  )
}

export function ConfirmDelete({ title, children, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const confirm = async () => {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }
  return (
    <Modal title={title} onClose={onClose}>
      <p>{children}</p>
      <ErrorNote error={error} />
      <div className="form-actions">
        <button type="button" className="btn danger" disabled={busy} onClick={confirm}>
          {busy ? 'Deleting…' : 'Delete'}
        </button>
        <button type="button" className="btn" onClick={onClose}>
          Cancel
        </button>
      </div>
    </Modal>
  )
}
