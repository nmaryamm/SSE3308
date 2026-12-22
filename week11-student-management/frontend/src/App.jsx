import { useEffect, useState } from "react";
import "./App.css";

const COURSES = [
  "Software Engineering",
  "Computer Science",
  "Information Systems",
  "Data Science",
  "Cybersecurity"
];

/* ---------- Small inline SVG icons ---------- */
const Icon = {
  user: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0z" />
    </svg>
  ),
  mail: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  ),
  book: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 6.5C10.5 5 8 4.5 3 4.5v14c5 0 7.5.5 9 2 1.5-1.5 4-2 9-2v-14c-5 0-7.5.5-9 2z" />
      <path d="M12 6.5v14" />
    </svg>
  ),
  chevron: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  ),
  plus: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12 5 5 9-10" />
    </svg>
  ),
  edit: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
      <path d="m13.5 6.5 4 4" />
    </svg>
  ),
  trash: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </svg>
  )
};

function GraduationCap() {
  return (
    <svg className="logo" viewBox="0 0 120 80" aria-hidden="true">
      {/* sparkle lines */}
      <g stroke="#8b80e8" strokeWidth="3" strokeLinecap="round">
        <path d="M98 8l-8 8" />
        <path d="M104 22l-10 3" />
        <path d="M102 37l-8-3" />
      </g>
      {/* cap */}
      <path d="M44 4 4 22l40 18 40-18z" fill="#6c5fd8" />
      <path d="M20 30v14c0 8 12 13 24 13s24-5 24-13V30L44 41z" fill="#7d71e0" />
      <path d="M78 25v24" stroke="#6c5fd8" strokeWidth="4" strokeLinecap="round" />
      <rect x="74" y="48" width="8" height="14" rx="4" fill="#6c5fd8" />
    </svg>
  );
}

function EmptyState() {
  return (
    <div className="empty">
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <g stroke="#8b80e8" strokeWidth="3" strokeLinecap="round">
          <path d="M55 4l2 6" />
          <path d="M67 4l-3 6" />
        </g>
        <circle cx="30" cy="34" r="11" fill="#d9d5f6" />
        <path d="M12 66c0-12 8-19 18-19s18 7 18 19z" fill="#d9d5f6" />
        <circle cx="90" cy="34" r="11" fill="#d9d5f6" />
        <path d="M72 66c0-12 8-19 18-19s18 7 18 19z" fill="#d9d5f6" />
        <circle cx="60" cy="32" r="13" fill="#c3bdf1" />
        <path d="M38 74c0-14 10-22 22-22s22 8 22 22z" fill="#c3bdf1" />
      </svg>
      <strong>No students yet</strong>
      <span>Add a student to get started!</span>
    </div>
  );
}

function App() {
  const [students, setStudents] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [course, setCourse] = useState("");
  const [editingId, setEditingId] = useState(null);

  async function loadStudents() {
    const response = await fetch("/api/students");
    const data = await response.json();
    setStudents(data);
  }

  async function addStudent(event) {
    event.preventDefault();

    const response = await fetch("/api/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, course })
    });

    if (!response.ok) {
      alert("Could not add student");
      return;
    }

    setName("");
    setEmail("");
    setCourse("");
    await loadStudents();
  }

  // Exercise 3: fill the form with the selected student
  function startEdit(student) {
    setEditingId(student.id);
    setName(student.name);
    setEmail(student.email);
    setCourse(student.course);
  }

  // Exercise 3: clear the form and leave edit mode
  function cancelEdit() {
    setEditingId(null);
    setName("");
    setEmail("");
    setCourse("");
  }

  // Exercise 3: send the changes to the PUT endpoint
  async function updateStudent(event) {
    event.preventDefault();

    const response = await fetch(`/api/students?id=${editingId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, course })
    });

    if (!response.ok) {
      alert("Could not update student");
      return;
    }

    cancelEdit();
    await loadStudents();
  }

  async function deleteStudent(id) {
    await fetch(`/api/students?id=${id}`, {
      method: "DELETE"
    });

    await loadStudents();
  }

  useEffect(() => {
    loadStudents();
  }, []);

  const isEditing = editingId !== null;

  return (
    <div className="page">
      <div className="blob blob-top" />
      <div className="blob blob-bottom" />

      <main className="container">
        <header className="hero">
          <GraduationCap />
          <h1>Student Management</h1>
        </header>

        <form className="card form" onSubmit={isEditing ? updateStudent : addStudent}>
          <label className="field">
            <span className="field-icon">{Icon.user}</span>
            <input
              placeholder="Name"
              value={name}
              onChange={event => setName(event.target.value)}
              required
            />
          </label>

          <label className="field">
            <span className="field-icon">{Icon.mail}</span>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              required
            />
          </label>

          <label className="field field-select">
            <span className="field-icon">{Icon.book}</span>
            <select
              value={course}
              onChange={event => setCourse(event.target.value)}
              className={course ? "" : "placeholder"}
              required
            >
              <option value="" disabled>Course</option>
              {COURSES.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
              {/* keep an existing value selectable even if not in the list */}
              {course && !COURSES.includes(course) && (
                <option value={course}>{course}</option>
              )}
            </select>
            <span className="chevron">{Icon.chevron}</span>
          </label>

          <div className="form-actions">
            <button type="submit" className="btn-primary">
              {isEditing ? Icon.check : Icon.plus}
              {isEditing ? "Update Student" : "Add Student"}
            </button>
            {isEditing && (
              <button type="button" className="btn-ghost" onClick={cancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="section-title">
          <h2>Student List</h2>
          <span className="rule" />
        </div>

        <div className="card table-card">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Course</th>
                <th className="actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.length === 0 ? (
                <tr>
                  <td colSpan="4">
                    <EmptyState />
                  </td>
                </tr>
              ) : (
                students.map(student => (
                  <tr
                    key={student.id}
                    className={student.id === editingId ? "editing" : ""}
                  >
                    <td className="name-cell">{student.name}</td>
                    <td>{student.email}</td>
                    <td>
                      {student.course && (
                        <span className="badge">{student.course}</span>
                      )}
                    </td>
                    <td className="actions-col">
                      <button
                        className="icon-btn"
                        title="Edit"
                        onClick={() => startEdit(student)}
                      >
                        {Icon.edit}
                      </button>
                      <button
                        className="icon-btn danger"
                        title="Delete"
                        onClick={() => deleteStudent(student.id)}
                      >
                        {Icon.trash}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

export default App;
