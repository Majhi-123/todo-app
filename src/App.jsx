import { useEffect, useMemo, useState } from 'react'
import './App.css'

const STORAGE_KEY = 'todo-app-items-v1'
const THEME_KEY = 'todo-app-theme-v1'

const initialTodos = [
  {
    id: crypto.randomUUID(),
    text: 'Plan the day',
    completed: false,
    dueDate: '',
  },
  {
    id: crypto.randomUUID(),
    text: 'Finish one important task',
    completed: false,
    dueDate: '',
  },
  {
    id: crypto.randomUUID(),
    text: 'Take a short walk',
    completed: true,
    dueDate: '',
  },
]

function App() {
  const [todos, setTodos] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return initialTodos

    // Backward-compatible hydration for older saved todo shape.
    return JSON.parse(saved).map((todo) => ({ dueDate: '', ...todo }))
  })
  const [newTodo, setNewTodo] = useState('')
  const [newDueDate, setNewDueDate] = useState('')
  const [filter, setFilter] = useState('all')
  const [editingId, setEditingId] = useState(null)
  const [editingText, setEditingText] = useState('')
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'dark')
  const [draggedId, setDraggedId] = useState(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
  }, [todos])

  useEffect(() => {
    localStorage.setItem(THEME_KEY, theme)
    document.body.dataset.theme = theme
  }, [theme])

  const remainingCount = useMemo(
    () => todos.filter((todo) => !todo.completed).length,
    [todos],
  )

  const filteredTodos = useMemo(() => {
    if (filter === 'active') {
      return todos.filter((todo) => !todo.completed)
    }

    if (filter === 'completed') {
      return todos.filter((todo) => todo.completed)
    }

    return todos
  }, [filter, todos])

  const addTodo = (event) => {
    event.preventDefault()
    const value = newTodo.trim()
    if (!value) return

    setTodos((current) => [
      {
        id: crypto.randomUUID(),
        text: value,
        completed: false,
        dueDate: newDueDate,
      },
      ...current,
    ])
    setNewTodo('')
    setNewDueDate('')
  }

  const toggleTodo = (id) => {
    setTodos((current) =>
      current.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo,
      ),
    )
  }

  const removeTodo = (id) => {
    setTodos((current) => current.filter((todo) => todo.id !== id))
  }

  const startEdit = (todo) => {
    setEditingId(todo.id)
    setEditingText(todo.text)
  }

  const saveEdit = (id) => {
    const value = editingText.trim()
    if (!value) {
      removeTodo(id)
    } else {
      setTodos((current) =>
        current.map((todo) => (todo.id === id ? { ...todo, text: value } : todo)),
      )
    }

    setEditingId(null)
    setEditingText('')
  }

  const clearCompleted = () => {
    setTodos((current) => current.filter((todo) => !todo.completed))
  }

  const onDragStart = (id) => {
    setDraggedId(id)
  }

  const onDragOver = (event) => {
    event.preventDefault()
  }

  const onDropOnTodo = (targetId) => {
    if (!draggedId || draggedId === targetId) return

    setTodos((current) => {
      const list = [...current]
      const sourceIndex = list.findIndex((todo) => todo.id === draggedId)
      const targetIndex = list.findIndex((todo) => todo.id === targetId)
      if (sourceIndex < 0 || targetIndex < 0) return current

      const [moved] = list.splice(sourceIndex, 1)
      list.splice(targetIndex, 0, moved)
      return list
    })

    setDraggedId(null)
  }

  const formatDueDate = (dateText) => {
    if (!dateText) return 'No due date'
    const formatted = new Date(`${dateText}T00:00:00`).toLocaleDateString()
    return `Due ${formatted}`
  }

  return (
    <main className="app-shell">
      <section className="todo-card">
        <header className="todo-header">
          <div>
            <h1>Todo App</h1>
            <p>Stay focused. Finish what matters.</p>
          </div>
          <button
            className="theme-toggle"
            type="button"
            onClick={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </header>

        <p className="drag-hint">Tip: drag and drop tasks to reorder.</p>

        <form onSubmit={addTodo} className="todo-form">
          <input
            type="text"
            placeholder="Add a new task..."
            value={newTodo}
            onChange={(event) => setNewTodo(event.target.value)}
            aria-label="New todo text"
          />
          <input
            type="date"
            value={newDueDate}
            onChange={(event) => setNewDueDate(event.target.value)}
            aria-label="Todo due date"
          />
          <button type="submit">Add</button>
        </form>

        <div className="todo-toolbar">
          <div className="filters">
            {['all', 'active', 'completed'].map((key) => (
              <button
                key={key}
                type="button"
                className={filter === key ? 'active' : ''}
                onClick={() => setFilter(key)}
              >
                {key[0].toUpperCase() + key.slice(1)}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={clearCompleted}
            disabled={!todos.some((todo) => todo.completed)}
          >
            Clear completed
          </button>
        </div>

        <ul className="todo-list">
          {filteredTodos.length === 0 ? (
            <li className="empty-state">No todos in this view.</li>
          ) : (
            filteredTodos.map((todo) => (
              <li
                key={todo.id}
                className={todo.completed ? 'completed' : ''}
                draggable
                onDragStart={() => onDragStart(todo.id)}
                onDragOver={onDragOver}
                onDrop={() => onDropOnTodo(todo.id)}
              >
                <label>
                  <input
                    type="checkbox"
                    checked={todo.completed}
                    onChange={() => toggleTodo(todo.id)}
                  />
                  <div className="todo-content">
                    {editingId === todo.id ? (
                      <input
                        className="edit-input"
                        value={editingText}
                        onChange={(event) => setEditingText(event.target.value)}
                        onBlur={() => saveEdit(todo.id)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') saveEdit(todo.id)
                          if (event.key === 'Escape') setEditingId(null)
                        }}
                        autoFocus
                      />
                    ) : (
                      <span>{todo.text}</span>
                    )}
                    <small>{formatDueDate(todo.dueDate)}</small>
                  </div>
                </label>
                <div className="todo-actions">
                  <button type="button" onClick={() => startEdit(todo)}>
                    Edit
                  </button>
                  <button type="button" onClick={() => removeTodo(todo.id)}>
                    Delete
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>

        <footer className="todo-footer">
          <strong>{remainingCount}</strong> task
          {remainingCount === 1 ? '' : 's'} remaining
        </footer>
      </section>
    </main>
  )
}

export default App
