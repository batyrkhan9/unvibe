import { useState, useEffect } from 'react'

const DEMO_CODE = `// A todo app built with Bolt.new — my first app!
// TODO: add authentication later
// FIXME: the delete endpoint sometimes fails

const express = require('express');
const mongoose = require('mongoose');
const app = express();

// Database connection
const DB_URI = process.env.DB_URI; // use env vars!
mongoose.connect(DB_URI);

// API Keys — never hardcode these!
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
const STRIPE_KEY = process.env.STRIPE_KEY;
const JWT_SECRET = process.env.JWT_SECRET;

app.use(express.json());

// Get all todos
app.get('/api/todos', async (req, res) => {
  console.log("Getting all todos");
  const todos = await mongoose.model('Todo').find();
  console.log("Found todos:", todos.length);
  res.json(todos);
});

// Create todo
app.post('/api/todos', async (req, res) => {
  console.log("Creating todo:", req.body);
  const todo = new (mongoose.model('Todo'))(req.body);
  const saved = await todo.save();
  console.log("Saved todo:", saved);
  res.json(saved);
});

// Delete todo
app.delete('/api/todos/:id', async (req, res) => {
  console.log("Deleting todo:", req.params.id);
  // HACK: this is a workaround for the delete bug
  const query = "DELETE FROM todos WHERE id = '" + req.params.id + "'";
  console.log("Running query:", query);
  // const result = await mongoose.model('Todo').findByIdAndDelete(req.params.id);
  // console.log("Deleted:", result);
  // res.json({ message: "Deleted" });
  eval('mongoose.model("Todo").findByIdAndDelete("' + req.params.id + '")');
  res.json({ message: "Deleted" });
});

// Search todos
app.get('/api/search', async (req, res) => {
  console.log("Searching for:", req.query.q);
  const results = await mongoose.model('Todo').find({
    title: { $regex: req.query.q }
  });
  res.json(results);
});

// Render todo in browser
app.get('/todo/:id', async (req, res) => {
  const todo = await mongoose.model('Todo').findById(req.params.id);
  const html = \`<div id="todo">\${todo.title}</div>\`;
  document.getElementById('app').innerHTML = todo.description;
  res.send(html);
});

// Admin panel
app.get('/admin', (req, res) => {
  // TODO: add admin authentication
  console.log("Admin panel accessed");
  res.sendFile('admin.html');
});

console.log("Starting server...");
app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});`

const TAGLINE = 'From vibes to production'

export default function CodeInput({ onUnvibe }) {
  const [code, setCode] = useState('')
  const [filename, setFilename] = useState('app.js')
  const [displayedTagline, setDisplayedTagline] = useState('')
  const [isTyping, setIsTyping] = useState(true)

  useEffect(() => {
    let i = 0
    const interval = setInterval(() => {
      if (i < TAGLINE.length) {
        setDisplayedTagline(TAGLINE.slice(0, i + 1))
        i++
      } else {
        setIsTyping(false)
        clearInterval(interval)
      }
    }, 60)
    return () => clearInterval(interval)
  }, [])

  const handleSubmit = () => {
    if (!code.trim()) return
    onUnvibe(code, filename)
  }

  const handleDemo = () => {
    setCode(DEMO_CODE)
    setFilename('broken-app.js')
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-start pt-16 px-4 pb-8" style={{ background: '#0a0a0a' }}>
      {/* Header */}
      <div className="text-center mb-8">
        <h1
          className="text-7xl font-bold mb-3 tracking-widest glow-green"
          style={{ color: '#00ff41', fontFamily: 'JetBrains Mono, monospace' }}
        >
          UNVIBE
        </h1>
        <div className="text-xl mb-2" style={{ color: '#e6edf3', fontFamily: 'JetBrains Mono, monospace', minHeight: '2rem' }}>
          <span style={{ color: '#00ff41' }}>{displayedTagline}</span>
          {isTyping && <span className="cursor-blink" style={{ color: '#00ff41' }}>_</span>}
        </div>
        <p style={{ color: '#8b949e', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.875rem' }}>
          Paste your vibe-coded app. Get production-ready code back.
        </p>
      </div>

      {/* Main card */}
      <div
        className="w-full max-w-4xl rounded-lg overflow-hidden"
        style={{ border: '1px solid #30363d', background: '#161b22' }}
      >
        {/* Filename bar */}
        <div
          className="flex items-center gap-3 px-4 py-3"
          style={{ borderBottom: '1px solid #30363d', background: '#0d1117' }}
        >
          <span style={{ color: '#8b949e', fontSize: '0.75rem' }}>FILE:</span>
          <input
            type="text"
            value={filename}
            onChange={e => setFilename(e.target.value)}
            className="bg-transparent outline-none text-sm"
            style={{
              color: '#00ff41',
              fontFamily: 'JetBrains Mono, monospace',
              border: '1px solid #30363d',
              borderRadius: '4px',
              padding: '2px 8px',
              width: '200px'
            }}
          />
          <button
            onClick={handleDemo}
            className="ml-auto text-xs px-3 py-1 rounded transition-colors"
            style={{
              color: '#00ff41',
              border: '1px solid #00ff41',
              background: 'transparent',
              fontFamily: 'JetBrains Mono, monospace',
              cursor: 'pointer'
            }}
            onMouseEnter={e => {
              e.target.style.background = '#00ff4120'
            }}
            onMouseLeave={e => {
              e.target.style.background = 'transparent'
            }}
          >
            [try demo]
          </button>
        </div>

        {/* Code textarea */}
        <textarea
          value={code}
          onChange={e => setCode(e.target.value)}
          placeholder="// Paste your vibe-coded app here..."
          className="w-full outline-none resize-none"
          style={{
            height: '400px',
            background: '#0d1117',
            color: '#00ff41',
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: '0.85rem',
            lineHeight: '1.6',
            padding: '16px',
            border: 'none',
          }}
          spellCheck={false}
        />

        {/* Footer bar */}
        <div
          className="px-4 py-2"
          style={{ borderTop: '1px solid #30363d', background: '#0d1117' }}
        >
          <span style={{ color: '#8b949e', fontSize: '0.7rem' }}>
            {code.split('\n').length} lines · {code.length} chars
          </span>
        </div>
      </div>

      {/* Unvibe button */}
      <div className="mt-6 flex flex-col items-center gap-3">
        <button
          onClick={handleSubmit}
          disabled={!code.trim()}
          className="btn-unvibe px-12 py-4 text-lg font-bold rounded tracking-widest transition-all"
          style={{
            background: code.trim() ? '#00ff41' : '#1a2a1a',
            color: code.trim() ? '#0a0a0a' : '#2a4a2a',
            fontFamily: 'JetBrains Mono, monospace',
            border: 'none',
            cursor: code.trim() ? 'pointer' : 'not-allowed',
            letterSpacing: '0.15em',
          }}
        >
          ▶ UNVIBE IT
        </button>
        <p style={{ color: '#4a5568', fontSize: '0.7rem', fontFamily: 'JetBrains Mono, monospace' }}>
          Powered by static analysis + Gemini 2.5 Flash
        </p>
      </div>
    </div>
  )
}
