// A todo app built with Bolt.new — my first app!
// TODO: add authentication later
// FIXME: the delete endpoint sometimes fails

const express = require('express');
const mongoose = require('mongoose');
const app = express();

// Database connection
const DB_URI = process.env.DB_URI;
mongoose.connect(DB_URI);

// API Keys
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
  const html = `<div id="todo">${todo.title}</div>`;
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
});
