import React, { useState, useEffect } from 'react';
import './App.css';

// API base URL — in K8s this will be overridden via env var at build time
// In local dev (docker-compose), the proxy in package.json handles it
const API_URL = process.env.REACT_APP_API_URL || '';

function App() {
  const [tasks, setTasks]       = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [adding, setAdding]     = useState(false);

  // ── Fetch all tasks on mount ──────────────────────────────
  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${API_URL}/api/tasks`);
      if (!res.ok) throw new Error('Failed to fetch tasks');
      const data = await res.json();
      setTasks(data);
    } catch (err) {
      setError('Could not connect to the server. Is the backend running?');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ── Add a new task ────────────────────────────────────────
  const addTask = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      setAdding(true);
      const res = await fetch(`${API_URL}/api/tasks`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ title: newTitle }),
      });
      if (!res.ok) throw new Error('Failed to add task');
      const task = await res.json();
      setTasks([task, ...tasks]);
      setNewTitle('');
    } catch (err) {
      setError('Failed to add task.');
      console.error(err);
    } finally {
      setAdding(false);
    }
  };

  // ── Toggle complete ───────────────────────────────────────
  const toggleTask = async (id) => {
    try {
      const res = await fetch(`${API_URL}/api/tasks/${id}`, {
        method: 'PATCH',
      });
      if (!res.ok) throw new Error('Failed to update task');
      const updated = await res.json();
      setTasks(tasks.map((t) => (t.id === id ? updated : t)));
    } catch (err) {
      setError('Failed to update task.');
      console.error(err);
    }
  };

  // ── Delete a task ─────────────────────────────────────────
  const deleteTask = async (id) => {
    try {
      const res = await fetch(`${API_URL}/api/tasks/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete task');
      setTasks(tasks.filter((t) => t.id !== id));
    } catch (err) {
      setError('Failed to delete task.');
      console.error(err);
    }
  };

  // ── Stats ─────────────────────────────────────────────────
  const total     = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending   = total - completed;

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-content">
          <h1>📋 Task Manager</h1>
          <p className="subtitle">Deployed on Kubernetes 🚀</p>
        </div>
        {/* Stats bar */}
        <div className="stats">
          <span className="stat total">Total: {total}</span>
          <span className="stat pending">Pending: {pending}</span>
          <span className="stat done">Done: {completed}</span>
        </div>
      </header>

      <main className="main">
        {/* Add Task Form */}
        <form className="add-form" onSubmit={addTask}>
          <input
            type="text"
            className="add-input"
            placeholder="What needs to be done?"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            disabled={adding}
          />
          <button
            type="submit"
            className="add-btn"
            disabled={adding || !newTitle.trim()}
          >
            {adding ? 'Adding…' : '+ Add Task'}
          </button>
        </form>

        {/* Error Banner */}
        {error && (
          <div className="error-banner">
            ⚠️ {error}
            <button onClick={() => setError(null)} className="dismiss">✕</button>
          </div>
        )}

        {/* Task List */}
        {loading ? (
          <div className="loading">Loading tasks…</div>
        ) : tasks.length === 0 ? (
          <div className="empty">No tasks yet. Add one above! 👆</div>
        ) : (
          <ul className="task-list">
            {tasks.map((task) => (
              <li key={task.id} className={`task-item ${task.completed ? 'completed' : ''}`}>
                <input
                  type="checkbox"
                  className="task-checkbox"
                  checked={task.completed}
                  onChange={() => toggleTask(task.id)}
                />
                <div className="task-body">
                  <span className="task-title">{task.title}</span>
                  <span className="task-date">
                    {new Date(task.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric', month: 'short', year: 'numeric',
                    })}
                  </span>
                </div>
                <button
                  className="delete-btn"
                  onClick={() => deleteTask(task.id)}
                  title="Delete task"
                >
                  🗑️
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>

      <footer className="footer">
        <p>React · Node.js · PostgreSQL · Kubernetes</p>
      </footer>
    </div>
  );
}

export default App;
