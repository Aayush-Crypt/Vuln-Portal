const { DatabaseSync } = require("node:sqlite");
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'data', 'portal.db');

const dataDir = path.join(__dirname, "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const db = new DatabaseSync(DB_PATH);

db.exec(`
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS tickets;
DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS files;
DROP TABLE IF EXISTS reports;
DROP TABLE IF EXISTS api_tokens;

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT DEFAULT 'employee',
  name TEXT,
  email TEXT,
  department TEXT,
  salary INTEGER,
  phone TEXT,
  address TEXT,
  hire_date TEXT,
  active INTEGER DEFAULT 1
);

CREATE TABLE tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subject TEXT,
  body TEXT,
  status TEXT DEFAULT 'open',
  priority TEXT DEFAULT 'normal',
  submitter_id INTEGER,
  submitter_name TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  assigned_to TEXT
);

CREATE TABLE messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_id INTEGER,
  to_id INTEGER,
  from_name TEXT,
  to_name TEXT,
  subject TEXT,
  body TEXT,
  read INTEGER DEFAULT 0,
  sent_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT,
  original_name TEXT,
  uploader_id INTEGER,
  uploader_name TEXT,
  mime_type TEXT,
  size INTEGER,
  uploaded_at TEXT DEFAULT (datetime('now')),
  public INTEGER DEFAULT 0
);

CREATE TABLE reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT,
  content TEXT,
  author TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  access_level TEXT DEFAULT 'all'
);

CREATE TABLE api_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  token TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
`);

// Seed users
const users = [
  { username: 'admin', password: 'admin123', role: 'admin', name: 'System Administrator', email: 'admin@corp.internal', department: 'IT', salary: 95000, phone: '555-0100', address: '1 Corp HQ, Business Park', hire_date: '2018-01-15' },
  { username: 'john.doe', password: 'password1', role: 'employee', name: 'John Doe', email: 'john.doe@corp.internal', department: 'Engineering', salary: 82000, phone: '555-0101', address: '42 Maple Street, Springfield', hire_date: '2020-03-10' },
  { username: 'jane.smith', password: 'letmein', role: 'employee', name: 'Jane Smith', email: 'jane.smith@corp.internal', department: 'Marketing', salary: 74000, phone: '555-0102', address: '7 Oak Avenue, Shelbyville', hire_date: '2019-07-22' },
  { username: 'hr.manager', password: 'hr2024', role: 'hr', name: 'Patricia HR', email: 'hr@corp.internal', department: 'Human Resources', salary: 88000, phone: '555-0103', address: '88 Pine Road, Capital City', hire_date: '2017-11-01' },
  { username: 'bob.wilson', password: 'bob123', role: 'employee', name: 'Bob Wilson', email: 'bob.wilson@corp.internal', department: 'Finance', salary: 79000, phone: '555-0104', address: '15 Elm Lane, Ogdenville', hire_date: '2021-01-05' },
  { username: 'alice.jones', password: 'alice456', role: 'employee', name: 'Alice Jones', email: 'alice.jones@corp.internal', department: 'Legal', salary: 91000, phone: '555-0105', address: '33 Birch Blvd, North Haverbrook', hire_date: '2016-09-14' },
  { username: 'guest', password: 'guest', role: 'guest', name: 'Guest User', email: 'guest@corp.internal', department: 'N/A', salary: 0, phone: '', address: '', hire_date: '2024-01-01' },
];

const insertUser = db.prepare(`INSERT INTO users (username,password,role,name,email,department,salary,phone,address,hire_date) VALUES (?,?,?,?,?,?,?,?,?,?)`);
users.forEach(u => insertUser.run(u.username, u.password, u.role, u.name, u.email, u.department, u.salary, u.phone, u.address, u.hire_date));

// Seed tickets
const tickets = [
  { subject: 'VPN not connecting', body: 'My VPN keeps dropping every 30 minutes. Please advise.', status: 'open', priority: 'high', submitter_id: 2, submitter_name: 'John Doe', assigned_to: 'admin' },
  { subject: 'Need software license', body: 'Requesting Adobe Creative Suite license for design work.', status: 'pending', priority: 'normal', submitter_id: 3, submitter_name: 'Jane Smith', assigned_to: 'admin' },
  { subject: 'Printer offline', body: 'Floor 3 printer is showing offline status.', status: 'closed', priority: 'low', submitter_id: 5, submitter_name: 'Bob Wilson', assigned_to: 'admin' },
  { subject: 'Password reset request', body: 'Please reset my account password.', status: 'open', priority: 'urgent', submitter_id: 6, submitter_name: 'Alice Jones', assigned_to: 'admin' },
  { subject: 'New employee onboarding', body: 'Need to set up workstation for new hire starting Monday.', status: 'open', priority: 'high', submitter_id: 4, submitter_name: 'Patricia HR', assigned_to: 'admin' },
];
const insertTicket = db.prepare(`INSERT INTO tickets (subject,body,status,priority,submitter_id,submitter_name,assigned_to) VALUES (?,?,?,?,?,?,?)`);
tickets.forEach(t => insertTicket.run(t.subject, t.body, t.status, t.priority, t.submitter_id, t.submitter_name, t.assigned_to));

// Seed messages
const msgs = [
  { from_id: 1, to_id: 2, from_name: 'System Administrator', to_name: 'John Doe', subject: 'Welcome', body: 'Welcome to the internal portal. Please review your profile.' },
  { from_id: 4, to_id: 2, from_name: 'Patricia HR', to_name: 'John Doe', subject: 'Annual Review', body: 'Your annual review is scheduled for next Friday at 2pm.' },
  { from_id: 2, to_id: 3, from_name: 'John Doe', to_name: 'Jane Smith', subject: 'Project update', body: 'Hey Jane, can you send me the latest campaign numbers?' },
];
const insertMsg = db.prepare(`INSERT INTO messages (from_id,to_id,from_name,to_name,subject,body) VALUES (?,?,?,?,?,?)`);
msgs.forEach(m => insertMsg.run(m.from_id, m.to_id, m.from_name, m.to_name, m.subject, m.body));

// Seed reports
const reports = [
  { title: 'Q1 2024 Financial Summary', content: '<h3>Revenue</h3><p>Total Q1 revenue: $4.2M — up 12% YoY. Engineering costs down 3%.</p>', author: 'Finance Team', access_level: 'all' },
  { title: 'HR Policy Update 2024', content: '<h3>Remote Work Policy</h3><p>Employees may work remotely up to 3 days per week pending manager approval.</p>', author: 'Patricia HR', access_level: 'all' },
  { title: 'Security Audit Report - CONFIDENTIAL', content: '<h3>Findings</h3><p>Multiple vulnerabilities identified in legacy systems. Remediation in progress.</p><p>Admin credentials rotated: see password manager vault entry #47.</p>', author: 'Security Team', access_level: 'admin' },
  { title: 'Salary Bands 2024', content: '<h3>Compensation Structure</h3><p>Band A: $60k-$75k | Band B: $75k-$90k | Band C: $90k-$120k</p>', author: 'Patricia HR', access_level: 'hr' },
];
const insertReport = db.prepare(`INSERT INTO reports (title,content,author,access_level) VALUES (?,?,?,?)`);
reports.forEach(r => insertReport.run(r.title, r.content, r.author, r.access_level));

// Seed API tokens
db.prepare(`INSERT INTO api_tokens (user_id,token) VALUES (?,?)`).run(1, 'sk-admin-tok-8f3a2b1c4d5e6f7a');
db.prepare(`INSERT INTO api_tokens (user_id,token) VALUES (?,?)`).run(2, 'sk-emp-tok-1a2b3c4d5e6f7890');

// Seed a fake document for path traversal testing
const docsDir = path.join(__dirname, 'public', 'documents');
if (!fs.existsSync(docsDir)) fs.mkdirSync(docsDir, { recursive: true });
fs.writeFileSync(path.join(docsDir, 'employee_handbook.pdf'), '%PDF-1.4 Fake handbook PDF for testing');
fs.writeFileSync(path.join(docsDir, 'it_policy.txt'), 'IT Policy: All systems must use approved software only.');
fs.writeFileSync(path.join(docsDir, 'onboarding_guide.txt'), 'Onboarding Guide: Welcome to CorpPortal. Your temp password is Welcome2024!');

console.log('✅ Database seeded successfully');
console.log('📁 Documents created in public/documents/');
db.close();
