import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import fs from "fs";
import pg from "pg";
import crypto from "crypto";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Database Wrapper Interface for unified PostgreSQL & SQLite access
interface DatabaseWrapper {
  isPg: boolean;
  all(sql: string, params?: any[]): Promise<any[]>;
  get(sql: string, params?: any[]): Promise<any>;
  run(sql: string, params?: any[]): Promise<{ lastID?: any; changes?: number }>;
  exec(sql: string): Promise<void>;
}

// Converts standard ? parameters into PostgreSQL dynamic $1, $2, etc placeholders
function transformQuery(sql: string, isPg: boolean): string {
  if (!isPg) return sql;
  let index = 1;
  return sql.replace(/\?/g, () => `$${index++}`);
}

class PgWrapper implements DatabaseWrapper {
  isPg = true;
  pool: pg.Pool;

  constructor(pool: pg.Pool) {
    this.pool = pool;
  }

  async all(sql: string, params: any[] = []): Promise<any[]> {
    const q = transformQuery(sql, true);
    const res = await this.pool.query(q, params);
    return res.rows;
  }

  async get(sql: string, params: any[] = []): Promise<any> {
    const q = transformQuery(sql, true);
    const res = await this.pool.query(q, params);
    return res.rows[0] || null;
  }

  async run(sql: string, params: any[] = []): Promise<{ lastID?: any; changes?: number }> {
    const q = transformQuery(sql, true);
    const res = await this.pool.query(q, params);
    return { changes: res.rowCount ?? undefined };
  }

  async exec(sql: string): Promise<void> {
    await this.pool.query(sql);
  }
}

interface JsonDbSchema {
  projects: any[];
  subscriptions: any[];
  tasks: any[];
  courses: any[];
  logs: any[];
  reports: any[];
  users: any[];
}

const DB_FILE = "./database.json";

function getJsonDb(): JsonDbSchema {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({
      projects: [],
      subscriptions: [],
      tasks: [],
      courses: [],
      logs: [],
      reports: [],
      users: []
    }, null, 2));
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    if (!parsed.users) {
      parsed.users = [];
    }
    return parsed;
  } catch (err) {
    return { projects: [], subscriptions: [], tasks: [], courses: [], logs: [], reports: [], users: [] };
  }
}

function saveJsonDb(data: JsonDbSchema) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

class SqliteWrapper implements DatabaseWrapper {
  isPg = false;

  async all(sql: string, params: any[] = []): Promise<any[]> {
    const s = sql.toLowerCase();
    const db = getJsonDb();

    if (s.includes("select * from projects")) {
      return db.projects;
    }
    if (s.includes("select * from subscriptions")) {
      return db.subscriptions;
    }
    if (s.includes("select * from tasks")) {
      return db.tasks;
    }
    if (s.includes("select * from courses")) {
      return db.courses;
    }
    if (s.includes("select * from logs")) {
      return db.logs;
    }
    if (s.includes("select * from reports")) {
      return db.reports;
    }
    if (s.includes("select * from users")) {
      if (s.includes("email =")) {
        const email = params[0]?.toLowerCase();
        return db.users.filter((u: any) => u.email.toLowerCase() === email);
      }
      return db.users;
    }
    return [];
  }

  async get(sql: string, params: any[] = []): Promise<any> {
    const s = sql.toLowerCase();
    const db = getJsonDb();

    if (s.includes("select count(*) as count from projects")) {
      return { count: db.projects.length };
    }
    return null;
  }

  async run(sql: string, params: any[] = []): Promise<{ lastID?: any; changes?: number }> {
    const s = sql.toLowerCase();
    const db = getJsonDb();

    // 1. DELETE QUERIES
    if (s.includes("delete from projects where id = ?")) {
      const [id] = params;
      db.projects = db.projects.filter((x: any) => x.id !== id);
      saveJsonDb(db);
      return { changes: 1 };
    }
    if (s.includes("delete from subscriptions where \"projectid\" = ?")) {
      const [projectId] = params;
      db.subscriptions = db.subscriptions.filter((x: any) => x.projectId !== projectId);
      saveJsonDb(db);
      return { changes: 1 };
    }
    if (s.includes("delete from subscriptions where id = ?")) {
      const [id] = params;
      db.subscriptions = db.subscriptions.filter((x: any) => x.id !== id);
      saveJsonDb(db);
      return { changes: 1 };
    }
    if (s.includes("delete from tasks where \"projectid\" = ?")) {
      const [projectId] = params;
      db.tasks = db.tasks.filter((x: any) => x.projectId !== projectId);
      saveJsonDb(db);
      return { changes: 1 };
    }
    if (s.includes("delete from tasks where id = ?")) {
      const [id] = params;
      db.tasks = db.tasks.filter((x: any) => x.id !== id);
      saveJsonDb(db);
      return { changes: 1 };
    }
    if (s.includes("delete from courses where id = ?")) {
      const [id] = params;
      db.courses = db.courses.filter((x: any) => x.id !== id);
      saveJsonDb(db);
      return { changes: 1 };
    }
    if (s.includes("delete from logs where \"targetid\" = ? and \"targettype\" = 'course'")) {
      const [targetId] = params;
      db.logs = db.logs.filter((x: any) => !(x.targetId === targetId && x.targetType === 'course'));
      saveJsonDb(db);
      return { changes: 1 };
    }
    if (s.includes("delete from logs where id = ?")) {
      const [id] = params;
      db.logs = db.logs.filter((x: any) => x.id !== id);
      saveJsonDb(db);
      return { changes: 1 };
    }

    // 2. INSERT / REPLACE QUERIES
    if (s.includes("insert into projects")) {
      const [id, name, description, createdAt, clientName, paidAmount, status, uptime, loadingSpeed, healthScore, lastChecked, techStack] = params;
      const record = {
        id, name, description, createdAt, clientName,
        paidAmount: Number(paidAmount) || 0,
        status, uptime: Number(uptime) || 100,
        loadingSpeed: Number(loadingSpeed) || 200,
        healthScore: Number(healthScore) || 100,
        lastChecked, techStack: typeof techStack === 'string' ? techStack : JSON.stringify(techStack || [])
      };
      const idx = db.projects.findIndex((x: any) => x.id === id);
      if (idx >= 0) db.projects[idx] = record;
      else db.projects.push(record);
      saveJsonDb(db);
      return { lastID: id, changes: 1 };
    }
    if (s.includes("insert into subscriptions")) {
      const [id, projectId, projectName, name, cost, billingCycle, nextPaymentDate, category, url, status] = params;
      const record = { id, projectId, projectName, name, cost: Number(cost) || 0, billingCycle, nextPaymentDate, category, url, status };
      const idx = db.subscriptions.findIndex((x: any) => x.id === id);
      if (idx >= 0) db.subscriptions[idx] = record;
      else db.subscriptions.push(record);
      saveJsonDb(db);
      return { lastID: id, changes: 1 };
    }
    if (s.includes("insert into tasks")) {
      const [id, projectId, projectName, title, status, priority, dueDate] = params;
      const record = { id, projectId, projectName, title, status, priority, dueDate };
      const idx = db.tasks.findIndex((x: any) => x.id === id);
      if (idx >= 0) db.tasks[idx] = record;
      else db.tasks.push(record);
      saveJsonDb(db);
      return { lastID: id, changes: 1 };
    }
    if (s.includes("insert into courses")) {
      const [id, name, provider, targetHours, completedHours, status, createdAt] = params;
      const record = { id, name, provider, targetHours: Number(targetHours) || 0, completedHours: Number(completedHours) || 0, status, createdAt };
      const idx = db.courses.findIndex((x: any) => x.id === id);
      if (idx >= 0) db.courses[idx] = record;
      else db.courses.push(record);
      saveJsonDb(db);
      return { lastID: id, changes: 1 };
    }
    if (s.includes("insert into logs")) {
      const [id, date, targetId, targetType, targetName, hoursSpent, summary, accomplishments, productivityRating] = params;
      const record = { id, date, targetId, targetType, targetName, hoursSpent: Number(hoursSpent) || 0, summary, accomplishments, productivityRating: Number(productivityRating) || 3 };
      const idx = db.logs.findIndex((x: any) => x.id === id);
      if (idx >= 0) db.logs[idx] = record;
      else db.logs.push(record);
      saveJsonDb(db);
      return { lastID: id, changes: 1 };
    }
    if (s.includes("insert into reports")) {
      const [id, createdAt, title, content, suggestedActions, totalRevenue, monthlyExpenses, netProfitMargin] = params;
      const record = { id, createdAt, title, content, suggestedActions, totalRevenue: Number(totalRevenue) || 0, monthlyExpenses: Number(monthlyExpenses) || 0, netProfitMargin: Number(netProfitMargin) || 100 };
      const idx = db.reports.findIndex((x: any) => x.id === id);
      if (idx >= 0) db.reports[idx] = record;
      else db.reports.push(record);
      saveJsonDb(db);
      return { lastID: id, changes: 1 };
    }
    if (s.includes("insert into users")) {
      const [id, name, email, password, createdAt] = params;
      const record = { id, name, email, password, createdAt };
      if (!db.users) db.users = [];
      const idx = db.users.findIndex((x: any) => x.id === id || x.email.toLowerCase() === email.toLowerCase());
      if (idx >= 0) db.users[idx] = record;
      else db.users.push(record);
      saveJsonDb(db);
      return { lastID: id, changes: 1 };
    }

    // 3. UPDATE QUERIES
    if (s.includes("update projects set uptime =")) {
      const [uptime, loadingSpeed, healthScore, lastChecked, id] = params;
      const item = db.projects.find((x: any) => x.id === id);
      if (item) {
        item.uptime = Number(uptime) || 100;
        item.loadingSpeed = Number(loadingSpeed) || 200;
        item.healthScore = Number(healthScore) || 100;
        item.lastChecked = lastChecked;
        saveJsonDb(db);
      }
      return { changes: 1 };
    }
    if (s.includes("update projects set name =")) {
      const [name, description, clientName, paidAmount, status, techStack, id] = params;
      const item = db.projects.find((x: any) => x.id === id);
      if (item) {
        item.name = name;
        item.description = description;
        item.clientName = clientName;
        item.paidAmount = Number(paidAmount) || 0;
        item.status = status;
        item.techStack = typeof techStack === 'string' ? techStack : JSON.stringify(techStack || []);
        saveJsonDb(db);
      }
      return { changes: 1 };
    }
    if (s.includes("update subscriptions set status =")) {
      const [status, id] = params;
      const item = db.subscriptions.find((x: any) => x.id === id);
      if (item) {
        item.status = status;
        saveJsonDb(db);
      }
      return { changes: 1 };
    }
    if (s.includes("update subscriptions set name =")) {
      const [name, cost, billingCycle, nextPaymentDate, category, url, status, id] = params;
      const item = db.subscriptions.find((x: any) => x.id === id);
      if (item) {
        item.name = name;
        item.cost = Number(cost) || 0;
        item.billingCycle = billingCycle;
        item.nextPaymentDate = nextPaymentDate;
        item.category = category;
        item.url = url;
        item.status = status;
        saveJsonDb(db);
      }
      return { changes: 1 };
    }
    if (s.includes("update tasks set status =")) {
      const [status, id] = params;
      const item = db.tasks.find((x: any) => x.id === id);
      if (item) {
        item.status = status;
        saveJsonDb(db);
      }
      return { changes: 1 };
    }
    if (s.includes("update tasks set title =")) {
      const [title, priority, dueDate, id] = params;
      const item = db.tasks.find((x: any) => x.id === id);
      if (item) {
        item.title = title;
        item.priority = priority;
        item.dueDate = dueDate;
        saveJsonDb(db);
      }
      return { changes: 1 };
    }
    if (s.includes("update courses set \"completedhours\" =")) {
      const [completedHours, status, id] = params;
      const item = db.courses.find((x: any) => x.id === id);
      if (item) {
        item.completedHours = Number(completedHours) || 0;
        item.status = status;
        saveJsonDb(db);
      }
      return { changes: 1 };
    }

    return { changes: 0 };
  }

  async exec(sql: string): Promise<void> {
    // No schema tables creation required for JSON
  }
}

let dbInstance: DatabaseWrapper | null = null;

async function getDatabase(): Promise<DatabaseWrapper> {
  if (dbInstance) {
    return dbInstance;
  }

  const dbUrl = process.env.DATABASE_URL;

  if (dbUrl && dbUrl.trim() !== "" && dbUrl !== "YOUR_POSTGRES_CONNECTION_STRING") {
    console.log("DATABASE_URL variable detected. Attempting connection to PostgreSQL database...");
    try {
      const pool = new pg.Pool({
        connectionString: dbUrl,
        // Automatic secure SSL settings for serverless clouds (Supabase, Neon, Render)
        ssl: dbUrl.includes("supabase") || dbUrl.includes("render") || dbUrl.includes("neon")
          ? { rejectUnauthorized: false }
          : undefined
      });

      // Quick query ping to test connectivity
      await pool.query("SELECT 1");
      console.log("💻 PostgreSQL database connection established successfully!");
      dbInstance = new PgWrapper(pool);
    } catch (pgErr: any) {
      console.error("❌ PostgreSQL database connection failed closely:", pgErr.message);
      console.log("⚠️ Fallback active: Initiating JSON storage pipeline as safe backup...");
    }
  }

  if (!dbInstance) {
    console.log("📁 Direct Portable JSON database active (database.json file workspace)...");
    dbInstance = new SqliteWrapper();
  }

  // Create unified relational schemas using quoted column casing compatible with both backends
  await dbInstance.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      "createdAt" TEXT NOT NULL,
      "clientName" TEXT NOT NULL,
      "paidAmount" REAL NOT NULL,
      status TEXT NOT NULL,
      uptime REAL NOT NULL,
      "loadingSpeed" INTEGER NOT NULL,
      "healthScore" INTEGER NOT NULL,
      "lastChecked" TEXT NOT NULL,
      "techStack" TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      "projectId" TEXT,
      "projectName" TEXT,
      name TEXT NOT NULL,
      cost REAL NOT NULL,
      "billingCycle" TEXT NOT NULL,
      "nextPaymentDate" TEXT NOT NULL,
      category TEXT NOT NULL,
      url TEXT NOT NULL,
      status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      "projectId" TEXT NOT NULL,
      "projectName" TEXT NOT NULL,
      title TEXT NOT NULL,
      status TEXT NOT NULL,
      priority TEXT NOT NULL,
      "dueDate" TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      provider TEXT NOT NULL,
      "targetHours" REAL NOT NULL,
      "completedHours" REAL NOT NULL,
      status TEXT NOT NULL,
      "createdAt" TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS logs (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      "targetId" TEXT NOT NULL,
      "targetType" TEXT NOT NULL,
      "targetName" TEXT NOT NULL,
      "hoursSpent" REAL NOT NULL,
      summary TEXT NOT NULL,
      accomplishments TEXT NOT NULL,
      "productivityRating" INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      "createdAt" TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      "suggestedActions" TEXT NOT NULL,
      "totalRevenue" REAL NOT NULL,
      "monthlyExpenses" REAL NOT NULL,
      "netProfitMargin" REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      "createdAt" TEXT NOT NULL
    );
  `);

  // Seed standard database records if currently empty
  const countProj = await dbInstance.get("SELECT COUNT(*) as count FROM projects");
  const countNum = countProj ? Number(countProj.count) || 0 : 0;
  if (countNum === 0) {
    console.log("Seeding operational database values for initial dashboard console launch...");

    const initialProjects = [
      {
        id: "proj-1",
        name: "Aether Fitness",
        description: "A customized client fitness log and community portal for personal trainers. Connects mobile and web workouts.",
        createdAt: "2026-02-15",
        clientName: "Aether Athletic Club",
        paidAmount: 5200,
        status: "active",
        uptime: 99.92,
        loadingSpeed: 280,
        healthScore: 96,
        lastChecked: "2026-06-11T22:30:00Z",
        techStack: JSON.stringify(["React", "Express", "Firebase", "Tailwind CSS"])
      },
      {
        id: "proj-2",
        name: "Arcade Battlegrounds",
        description: "A real-time multiplayer arcade matchmaking canvas lobby and tournament scoreboard application.",
        createdAt: "2025-11-10",
        clientName: "Pixel Arcade Guild",
        paidAmount: 3800,
        status: "maintenance",
        uptime: 98.45,
        loadingSpeed: 890,
        healthScore: 72,
        lastChecked: "2026-06-11T22:30:00Z",
        techStack: JSON.stringify(["Vite", "Socket.io", "NodeJS", "Redis"])
      },
      {
        id: "proj-3",
        name: "Nova SaaS CRM",
        description: "Customer pipeline automation and marketing email CRM template delivered to a logistics agency.",
        createdAt: "2026-04-01",
        clientName: "Nova Shipping Corp",
        paidAmount: 8400,
        status: "completed",
        uptime: 99.98,
        loadingSpeed: 190,
        healthScore: 99,
        lastChecked: "2026-06-11T22:30:00Z",
        techStack: JSON.stringify(["Next.js", "PostgreSQL", "Tailwind CSS", "Resend API"])
      },
      {
        id: "proj-4",
        name: "Lingo Safari",
        description: "Kids interactive gamified language flashcards utilizing AI voice synthesis for speech analytics.",
        createdAt: "2026-01-05",
        clientName: "Safari Learning LLC",
        paidAmount: 4100,
        status: "paused",
        uptime: 100.0,
        loadingSpeed: 420,
        healthScore: 89,
        lastChecked: "2026-06-11T22:30:00Z",
        techStack: JSON.stringify(["React", "Supabase", "HuggingFace API", "Web Audio"])
      }
    ];

    for (const p of initialProjects) {
      await dbInstance.run(
        `INSERT INTO projects (id, name, description, "createdAt", "clientName", "paidAmount", status, uptime, "loadingSpeed", "healthScore", "lastChecked", "techStack")
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [p.id, p.name, p.description, p.createdAt, p.clientName, p.paidAmount, p.status, p.uptime, p.loadingSpeed, p.healthScore, p.lastChecked, p.techStack]
      );
    }

    const initialSubscriptions = [
      { id: "sub-1", projectId: "proj-1", projectName: "Aether Fitness", name: "Firebase Spark Plus tier", cost: 25, billingCycle: "monthly", nextPaymentDate: "2026-06-18", category: "database", url: "https://console.firebase.google.com", status: "active" },
      { id: "sub-2", projectId: "proj-1", projectName: "Aether Fitness", name: "GoDaddy Premium Domain Name", cost: 15, billingCycle: "yearly", nextPaymentDate: "2027-02-15", category: "domain", url: "https://godaddy.com", status: "active" },
      { id: "sub-3", projectId: "proj-2", projectName: "Arcade Battlegrounds", name: "Heroku Server Dynos (Standard-2X)", cost: 50, billingCycle: "monthly", nextPaymentDate: "2026-06-14", category: "hosting", url: "https://heroku.com", status: "active" },
      { id: "sub-4", projectId: "proj-2", projectName: "Arcade Battlegrounds", name: "Upstash Redis Cloud managed database", cost: 19, billingCycle: "monthly", nextPaymentDate: "2026-06-25", category: "database", url: "https://upstash.com", status: "active" },
      { id: "sub-5", projectId: "proj-3", projectName: "Nova SaaS CRM", name: "Vercel Web Pro Hosting Plan", cost: 20, billingCycle: "monthly", nextPaymentDate: "2026-07-01", category: "hosting", url: "https://vercel.com", status: "active" },
      { id: "sub-6", projectId: "proj-3", projectName: "Nova SaaS CRM", name: "Supabase Dedicated db.m6 Instances", cost: 29, billingCycle: "monthly", nextPaymentDate: "2026-06-29", category: "database", url: "https://supabase.com", status: "active" },
      { id: "sub-7", projectId: "proj-3", projectName: "Nova SaaS CRM", name: "Resend Email Broadcast Limit Plan", cost: 19, billingCycle: "monthly", nextPaymentDate: "2026-06-20", category: "email", url: "https://resend.com", status: "active" },
      { id: "sub-8", projectId: "proj-4", projectName: "Lingo Safari", name: "OpenAI Token Subscription Allowance", cost: 45, billingCycle: "monthly", nextPaymentDate: "2026-06-15", category: "api", url: "https://openai.com", status: "active" },
      { id: "sub-9", projectId: "proj-4", projectName: "Lingo Safari", name: "Vercel Hobby Premium Domain Redirect", cost: 12, billingCycle: "yearly", nextPaymentDate: "2026-08-05", category: "domain", url: "https://vercel.com", status: "active" }
    ];

    for (const s of initialSubscriptions) {
      await dbInstance.run(
        `INSERT INTO subscriptions (id, "projectId", "projectName", name, cost, "billingCycle", "nextPaymentDate", category, url, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [s.id, s.projectId, s.projectName, s.name, s.cost, s.billingCycle, s.nextPaymentDate, s.category, s.url, s.status]
      );
    }

    const initialTasks = [
      { id: "task-1", projectId: "proj-1", projectName: "Aether Fitness", title: "Configure Stripe webhook handler for billing syncing", status: "todo", priority: "medium", dueDate: "2026-06-25" },
      { id: "task-2", projectId: "proj-1", projectName: "Aether Fitness", title: "Refactor workout feed to paginate loading images", status: "in_progress", priority: "high", dueDate: "2026-06-16" },
      { id: "task-3", projectId: "proj-2", projectName: "Arcade Battlegrounds", title: "Introduce gzip compression to sockets for slower clients", status: "todo", priority: "high", dueDate: "2026-06-15" },
      { id: "task-4", projectId: "proj-2", projectName: "Arcade Battlegrounds", title: "Audit Redis key expiration flags to purge stale rooms", status: "completed", priority: "medium", dueDate: "2026-06-10" },
      { id: "task-5", projectId: "proj-3", projectName: "Nova SaaS CRM", title: "Run database indices review on client interaction tables", status: "todo", priority: "low", dueDate: "2026-07-10" },
      { id: "task-6", projectId: "proj-4", projectName: "Lingo Safari", title: "Disable OpenAI endpoint triggers while application is suspended", status: "todo", priority: "high", dueDate: "2026-06-14" }
    ];

    for (const t of initialTasks) {
      await dbInstance.run(
        `INSERT INTO tasks (id, "projectId", "projectName", title, status, priority, "dueDate")
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [t.id, t.projectId, t.projectName, t.title, t.status, t.priority, t.dueDate]
      );
    }

    const initialCourses = [
      { id: "course-1", name: "Advanced Machine Learning Specialization", provider: "Coursera", targetHours: 40, completedHours: 15, status: "active", createdAt: "2026-05-10" },
      { id: "course-2", name: "Full-Stack Web Development Boot Camp", provider: "Udemy", targetHours: 60, completedHours: 60, status: "completed", createdAt: "2026-01-20" },
      { id: "course-3", name: "System Design & Distributed Architectures", provider: "Self-Taught & Tech RFCs", targetHours: 20, completedHours: 8, status: "active", createdAt: "2026-05-25" }
    ];

    for (const c of initialCourses) {
      await dbInstance.run(
        `INSERT INTO courses (id, name, provider, "targetHours", "completedHours", status, "createdAt")
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [c.id, c.name, c.provider, c.targetHours, c.completedHours, c.status, c.createdAt]
      );
    }

    const initialProgressLogs = [
      {
        id: "log-1",
        date: "2026-06-12",
        targetId: "proj-1",
        targetType: "project",
        targetName: "Aether Fitness",
        hoursSpent: 2,
        summary: "Refactored workout feed to paginate images and tested Stripe checkout webhook",
        accomplishments: JSON.stringify([
          "Added Pagination logic in the backend controller files",
          "Fixed metadata mapping inside standard webhook state parsers",
          "Created dynamic visual loaders matching standard Tailwind specs"
        ]),
        productivityRating: 5
      },
      {
        id: "log-2",
        date: "2026-06-11",
        targetId: "course-1",
        targetType: "course",
        targetName: "Advanced Machine Learning Specialization",
        hoursSpent: 3.5,
        summary: "Underwent neural network backpropagation equations and configured PyTorch playground matrices",
        accomplishments: JSON.stringify([
          "Completed Backprop math calculations on whiteboard",
          "Successfully built a 3-layer neural network from scratch in tensor",
          "Aced Coursera intermediate week-3 assessment with full tier points"
        ]),
        productivityRating: 4
      },
      {
        id: "log-3",
        date: "2026-06-10",
        targetId: "proj-2",
        targetType: "project",
        targetName: "Arcade Battlegrounds",
        hoursSpent: 1.5,
        summary: "Audited Redis connection states and implemented room expiration triggers to prevent memory overflow",
        accomplishments: JSON.stringify([
          "Wrote custom clean interval matching battle arena rooms",
          "Reduced CPU spiking by 15% during simulation matchmakers"
        ]),
        productivityRating: 4
      },
      {
        id: "log-4",
        date: "2026-06-09",
        targetId: "course-3",
        targetType: "course",
        targetName: "System Design & Distributed Architectures",
        hoursSpent: 2,
        summary: "Researched multi-layer caching, CDN invalidations, and cache consistency guidelines",
        accomplishments: JSON.stringify([
          "Summarized write-through vs write-behind optimization pathways",
          "Analyzed standard fallback indices in distributed DB setups"
        ]),
        productivityRating: 3
      }
    ];

    for (const l of initialProgressLogs) {
      await dbInstance.run(
        `INSERT INTO logs (id, date, "targetId", "targetType", "targetName", "hoursSpent", summary, accomplishments, "productivityRating")
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [l.id, l.date, l.targetId, l.targetType, l.targetName, l.hoursSpent, l.summary, l.accomplishments, l.productivityRating]
      );
    }

    const seedReport = {
      id: "report-seed-001",
      createdAt: "2026-06-12",
      title: "Inaugural Portfolio Architecture & Billing Audit",
      content: `# Initial Portfolio Diagnostic Operations Report\n*Compiled by Freelance Office Diagnostics Office*\n\nWelcome to your local operations center. This comprehensive report is prepared by evaluating your active technological stack, server response times, billing cycles, and feature pipelines.\n\n---\n\n## 1. Financial Layout Analysis\nYour overall operational profit metrics show highly sustainable ratios, protected by low cloud server costs relative to client payment fees:\n\n*   **Total Logged Client Revenue Fees:** $21,500.00\n*   **Active Software Monthly Spending:** $181.00/mo ($2,172.00/yr)\n*   **Annual Combined Profit Margin:** ~89.8% (Net annual profit of $19,328.00)\n\n### Category Allotment Overview\n*   **Database Fees:** $73.00/mo\n*   **Hosting Plans:** $70.00/mo\n*   **SaaS Integration APIs:** $45.00/mo\n*   **Transactional Broadcast Email:** $19.00/mo\n\n---\n\n## 2. Infrastructure Health & Speed Diagnosis\nOur active ping monitors are tracking deployment performance against standard service latency markers:\n\n*   **High Performance Nodes**: Both **Nova SaaS CRM** and **Aether Fitness** are performing at excellent parameters and displaying 100% operational uptime bounds.\n*   **Severely Degraded (Arcade Battlegrounds)**: Uptime has fallen to **98.45%** with paint delay indexes reaching **890ms**. This slow rendering state triggers user exits on interactive lobbies.\n    *   *Pathway to fix*: Compress underlying game asset bundles, introduce Socket payload gzip headers, and verify Redis connection pools are not overflowing.\n\n---\n\n## 3. Subscription Leakage Warnings\n*   **Suspended Asset Drainage (Lingo Safari)**: This project phase is registered as **paused**, meaning client operations are suspended. However, an active recurring subscription for the OpenAI token quota ($45.00/mo) is still running in the background.\n    *   *Pathway to fix*: Switch the OpenAI tier to pay-as-you-go or suspend billing thresholds while operations are halted.`,
      suggestedActions: JSON.stringify([
        {
          type: "improve",
          project: "Arcade Battlegrounds",
          description: "Compact web bundle payloads and compress socket buffers. Loading speed index is slow (890ms) – reduce below 400ms standard.",
          targetDate: "2026-06-15"
        },
        {
          type: "check",
          project: "Lingo Safari",
          description: "Project operations are paused, yet OpenAI subscription remains active. Identify if API endpoints can be dormant to avoid billing leakage.",
          targetDate: "2026-06-14"
        }
      ]),
      totalRevenue: 21500,
      monthlyExpenses: 181.0,
      netProfitMargin: 89.8
    };

    await dbInstance.run(
      `INSERT INTO reports (id, "createdAt", title, content, "suggestedActions", "totalRevenue", "monthlyExpenses", "netProfitMargin")
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [seedReport.id, seedReport.createdAt, seedReport.title, seedReport.content, seedReport.suggestedActions, seedReport.totalRevenue, seedReport.monthlyExpenses, seedReport.netProfitMargin]
    );
  }

  return dbInstance;
}

// Lazy-initialization helper for GoogleGenAI to ensure dev server starts safely without keys
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === "MY_GEMINI_API_KEY") {
      throw new Error("GEMINI_API_KEY is not configured or is using the default placeholder.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        }
      }
    });
  }
  return aiClient;
}

// REST ENDPOINTS

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email and password are required fields." });
    }
    const d = await getDatabase();
    
    // Check if user already exists
    const existing = await d.all("SELECT * FROM users WHERE email = ?", [email.toLowerCase().trim()]);
    if (existing && existing.length > 0) {
      return res.status(400).json({ error: "A user with this email address already exists." });
    }

    const id = "user_" + Math.random().toString(36).substring(2, 11);
    const hashedPassword = crypto.createHash("sha256").update(password).digest("hex");
    const createdAt = new Date().toISOString();

    await d.run(
      "INSERT INTO users (id, name, email, password, \"createdAt\") VALUES (?, ?, ?, ?, ?)",
      [id, name, email.toLowerCase().trim(), hashedPassword, createdAt]
    );

    res.status(201).json({
      uid: id,
      displayName: name,
      email: email.toLowerCase().trim()
    });
  } catch (err: any) {
    console.error("Auth registration backend failure:", err);
    res.status(500).json({ error: "Internal Auth Registration Failure: " + err.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required fields." });
    }
    const d = await getDatabase();
    const rows = await d.all("SELECT * FROM users WHERE email = ?", [email.toLowerCase().trim()]);
    if (!rows || rows.length === 0) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const dbUser = rows[0];
    const incomingHash = crypto.createHash("sha256").update(password).digest("hex");
    if (dbUser.password !== incomingHash) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    res.json({
      uid: dbUser.id,
      displayName: dbUser.name,
      email: dbUser.email
    });
  } catch (err: any) {
    console.error("Auth login backend failure:", err);
    res.status(500).json({ error: "Internal Auth Login Failure: " + err.message });
  }
});

app.get("/api/db-status", async (req, res) => {
  try {
    const d = await getDatabase();
    res.json({ isPg: d.isPg });
  } catch (err: any) {
    res.json({ isPg: false, error: err.message });
  }
});

// 1. PROJECTS CRUD
app.get("/api/projects", async (req, res) => {
  try {
    const d = await getDatabase();
    const rows = await d.all("SELECT * FROM projects");
    res.json(rows.map((row: any) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      createdAt: row.createdAt,
      clientName: row.clientName,
      paidAmount: Number(row.paidAmount) || 0,
      status: row.status,
      techStack: JSON.parse(row.techStack || "[]"),
      performance: {
        uptime: Number(row.uptime) || 100,
        loadingSpeed: Number(row.loadingSpeed) || 200,
        healthScore: Number(row.healthScore) || 100,
        lastChecked: row.lastChecked
      }
    })));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/projects", async (req, res) => {
  try {
    const d = await getDatabase();
    const p = req.body;
    await d.run(
      `INSERT INTO projects (id, name, description, "createdAt", "clientName", "paidAmount", status, uptime, "loadingSpeed", "healthScore", "lastChecked", "techStack")
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name,
         description = EXCLUDED.description,
         "createdAt" = EXCLUDED."createdAt",
         "clientName" = EXCLUDED."clientName",
         "paidAmount" = EXCLUDED."paidAmount",
         status = EXCLUDED.status,
         uptime = EXCLUDED.uptime,
         "loadingSpeed" = EXCLUDED."loadingSpeed",
         "healthScore" = EXCLUDED."healthScore",
         "lastChecked" = EXCLUDED."lastChecked",
         "techStack" = EXCLUDED."techStack"`,
      [
        p.id,
        p.name,
        p.description,
        p.createdAt,
        p.clientName,
        Number(p.paidAmount) || 0,
        p.status,
        Number(p.performance?.uptime) || 100,
        Number(p.performance?.loadingSpeed) || 200,
        Number(p.performance?.healthScore) || 100,
        p.performance?.lastChecked || new Date().toISOString(),
        JSON.stringify(p.techStack || [])
      ]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/projects/:id", async (req, res) => {
  try {
    const d = await getDatabase();
    const id = req.params.id;
    const p = req.body;
    
    if (p.performance) {
      await d.run(
        `UPDATE projects SET uptime = ?, "loadingSpeed" = ?, "healthScore" = ?, "lastChecked" = ? WHERE id = ?`,
        [p.performance.uptime, p.performance.loadingSpeed, p.performance.healthScore, p.performance.lastChecked, id]
      );
    } else {
      await d.run(
        `UPDATE projects SET name = ?, description = ?, "clientName" = ?, "paidAmount" = ?, status = ?, "techStack" = ? WHERE id = ?`,
        [p.name, p.description, p.clientName, Number(p.paidAmount) || 0, p.status, JSON.stringify(p.techStack || []), id]
      );
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/projects/:id", async (req, res) => {
  try {
    const d = await getDatabase();
    const id = req.params.id;
    await d.run("DELETE FROM projects WHERE id = ?", [id]);
    await d.run(`DELETE FROM subscriptions WHERE "projectId" = ?`, [id]);
    await d.run(`DELETE FROM tasks WHERE "projectId" = ?`, [id]);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. SUBSCRIPTIONS CRUD
app.get("/api/subscriptions", async (req, res) => {
  try {
    const d = await getDatabase();
    const rows = await d.all("SELECT * FROM subscriptions");
    res.json(rows.map((row: any) => ({
      ...row,
      cost: Number(row.cost) || 0
    })));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/subscriptions", async (req, res) => {
  try {
    const d = await getDatabase();
    const s = req.body;
    await d.run(
      `INSERT INTO subscriptions (id, "projectId", "projectName", name, cost, "billingCycle", "nextPaymentDate", category, url, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         "projectId" = EXCLUDED."projectId",
         "projectName" = EXCLUDED."projectName",
         name = EXCLUDED.name,
         cost = EXCLUDED.cost,
         "billingCycle" = EXCLUDED."billingCycle",
         "nextPaymentDate" = EXCLUDED."nextPaymentDate",
         category = EXCLUDED.category,
         url = EXCLUDED.url,
         status = EXCLUDED.status`,
      [s.id, s.projectId, s.projectName, s.name, Number(s.cost) || 0, s.billingCycle, s.nextPaymentDate, s.category, s.url, s.status]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/subscriptions/:id", async (req, res) => {
  try {
    const d = await getDatabase();
    const id = req.params.id;
    const s = req.body;
    
    if ("status" in s && Object.keys(s).length === 1) {
      await d.run(`UPDATE subscriptions SET status = ? WHERE id = ?`, [s.status, id]);
    } else {
      await d.run(
        `UPDATE subscriptions SET name = ?, cost = ?, "billingCycle" = ?, "nextPaymentDate" = ?, category = ?, url = ?, status = ? WHERE id = ?`,
        [s.name, Number(s.cost) || 0, s.billingCycle, s.nextPaymentDate, s.category, s.url, s.status, id]
      );
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/subscriptions/:id", async (req, res) => {
  try {
    const d = await getDatabase();
    const id = req.params.id;
    await d.run("DELETE FROM subscriptions WHERE id = ?", [id]);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. TASKS CRUD
app.get("/api/tasks", async (req, res) => {
  try {
    const d = await getDatabase();
    const rows = await d.all("SELECT * FROM tasks");
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/tasks", async (req, res) => {
  try {
    const d = await getDatabase();
    const t = req.body;
    await d.run(
      `INSERT INTO tasks (id, "projectId", "projectName", title, status, priority, "dueDate")
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         "projectId" = EXCLUDED."projectId",
         "projectName" = EXCLUDED."projectName",
         title = EXCLUDED.title,
         status = EXCLUDED.status,
         priority = EXCLUDED.priority,
         "dueDate" = EXCLUDED."dueDate"`,
      [t.id, t.projectId, t.projectName, t.title, t.status, t.priority, t.dueDate]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/tasks/:id", async (req, res) => {
  try {
    const d = await getDatabase();
    const id = req.params.id;
    const t = req.body;
    
    if ("status" in t && Object.keys(t).length === 1) {
      await d.run(`UPDATE tasks SET status = ? WHERE id = ?`, [t.status, id]);
    } else {
      await d.run(
        `UPDATE tasks SET title = ?, priority = ?, "dueDate" = ? WHERE id = ?`,
        [t.title, t.priority, t.dueDate, id]
      );
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/tasks/:id", async (req, res) => {
  try {
    const d = await getDatabase();
    const id = req.params.id;
    await d.run("DELETE FROM tasks WHERE id = ?", [id]);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. COURSES CRUD
app.get("/api/courses", async (req, res) => {
  try {
    const d = await getDatabase();
    const rows = await d.all("SELECT * FROM courses");
    res.json(rows.map((row: any) => ({
      ...row,
      targetHours: Number(row.targetHours) || 0,
      completedHours: Number(row.completedHours) || 0
    })));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/courses", async (req, res) => {
  try {
    const d = await getDatabase();
    const c = req.body;
    await d.run(
      `INSERT INTO courses (id, name, provider, "targetHours", "completedHours", status, "createdAt")
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name,
         provider = EXCLUDED.provider,
         "targetHours" = EXCLUDED."targetHours",
         "completedHours" = EXCLUDED."completedHours",
         status = EXCLUDED.status,
         "createdAt" = EXCLUDED."createdAt"`,
      [c.id, c.name, c.provider, Number(c.targetHours) || 0, Number(c.completedHours) || 0, c.status, c.createdAt]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/courses/:id", async (req, res) => {
  try {
    const d = await getDatabase();
    const id = req.params.id;
    const c = req.body;
    await d.run(
      `UPDATE courses SET "completedHours" = ?, status = ? WHERE id = ?`,
      [Number(c.completedHours) || 0, c.status, id]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/courses/:id", async (req, res) => {
  try {
    const d = await getDatabase();
    const id = req.params.id;
    await d.run("DELETE FROM courses WHERE id = ?", [id]);
    await d.run(`DELETE FROM logs WHERE "targetId" = ? AND "targetType" = 'course'`, [id]);
    res.json({ success: true });
  } catch (err: any) {
    res.status(550).json({ error: err.message });
  }
});

// 5. PROGRESS STUDY/WORK LOGS CRUD
app.get("/api/logs", async (req, res) => {
  try {
    const d = await getDatabase();
    const rows = await d.all("SELECT * FROM logs");
    res.json(rows.map((row: any) => ({
      ...row,
      hoursSpent: Number(row.hoursSpent) || 0,
      productivityRating: Number(row.productivityRating) || 3,
      accomplishments: JSON.parse(row.accomplishments || "[]")
    })));
  } catch (err: any) {
    res.status(505).json({ error: err.message });
  }
});

app.post("/api/logs", async (req, res) => {
  try {
    const d = await getDatabase();
    const l = req.body;
    await d.run(
      `INSERT INTO logs (id, date, "targetId", "targetType", "targetName", "hoursSpent", summary, accomplishments, "productivityRating")
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         date = EXCLUDED.date,
         "targetId" = EXCLUDED."targetId",
         "targetType" = EXCLUDED."targetType",
         "targetName" = EXCLUDED."targetName",
         "hoursSpent" = EXCLUDED."hoursSpent",
         summary = EXCLUDED.summary,
         accomplishments = EXCLUDED.accomplishments,
         "productivityRating" = EXCLUDED."productivityRating"`,
      [
        l.id,
        l.date,
        l.targetId,
        l.targetType,
        l.targetName,
        Number(l.hoursSpent) || 0,
        l.summary,
        JSON.stringify(l.accomplishments || []),
        Number(l.productivityRating) || 3
      ]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/logs/:id", async (req, res) => {
  try {
    const d = await getDatabase();
    const id = req.params.id;
    await d.run("DELETE FROM logs WHERE id = ?", [id]);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. REPORTS ARCHIVE
app.get("/api/reports", async (req, res) => {
  try {
    const d = await getDatabase();
    const rows = await d.all("SELECT * FROM reports");
    res.json(rows.map((row: any) => ({
      id: row.id,
      createdAt: row.createdAt,
      title: row.title,
      content: row.content,
      suggestedActions: JSON.parse(row.suggestedActions || "[]"),
      financialSummary: {
        totalRevenue: Number(row.totalRevenue) || 0,
        monthlyExpenses: Number(row.monthlyExpenses) || 0,
        netProfitMargin: Number(row.netProfitMargin) || 100
      }
    })));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/reports/save", async (req, res) => {
  try {
    const d = await getDatabase();
    const r = req.body;
    await d.run(
      `INSERT INTO reports (id, "createdAt", title, content, "suggestedActions", "totalRevenue", "monthlyExpenses", "netProfitMargin")
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         "createdAt" = EXCLUDED."createdAt",
         title = EXCLUDED.title,
         content = EXCLUDED.content,
         "suggestedActions" = EXCLUDED."suggestedActions",
         "totalRevenue" = EXCLUDED."totalRevenue",
         "monthlyExpenses" = EXCLUDED."monthlyExpenses",
         "netProfitMargin" = EXCLUDED."netProfitMargin"`,
      [
        r.id,
        r.createdAt,
        r.title,
        r.content,
        JSON.stringify(r.suggestedActions || []),
        Number(r.financialSummary?.totalRevenue) || 0,
        Number(r.financialSummary?.monthlyExpenses) || 0,
        Number(r.financialSummary?.netProfitMargin) || 0
      ]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


// REPORT GENERATION (WITH AUTOMATIC RELATIONAL LEDGER HISTORY AUTO-SAVE)
app.post("/api/reports/generate", async (req, res) => {
  try {
    const { projects = [], subscriptions = [], tasks = [] } = req.body;

    const financialSummary = {
      totalRevenue: projects.reduce((acc: number, cur: any) => acc + (Number(cur.paidAmount) || 0), 0),
      monthlyExpenses: subscriptions
        .filter((sub: any) => sub.status === "active")
        .reduce((acc: number, sub: any) => {
          const cost = Number(sub.cost) || 0;
          return acc + (sub.billingCycle === "yearly" ? cost / 12 : cost);
        }, 0),
    };

    let generatedReport: any = null;

    try {
      const ai = getGeminiClient();
      const prompt = `
You are the Gemini Project Diagnostics Agent, an expert freelance consultant and operations engineer.
Analyse the following portfolio of system projects, recurring software subscriptions, and future feature roadmaps:

Freelance Office Data:
- PROJECTS:
${JSON.stringify(projects, null, 2)}

- SUBSCRIPTIONS (3rd-party recurring service fees):
${JSON.stringify(subscriptions, null, 2)}

- TASKS / ROADMAP (future engineering works):
${JSON.stringify(tasks, null, 2)}

Please perform a rigorous operational diagnostic audit.
Analyze and report on the following guidelines:
1. Subscription Costs & Renewal Forecast (indicate next 30-day billings, warn about subscriptions on high-cost tools like server clusters, and point out duplicate API costs or cheaper infrastructure optimizations e.g. Heroku vs Render, SQLite / Neon vs huge RDS nodes based on tech stack).
2. Project Health & Speed Diagnosis (uptime percentages, loading times, and pinpoint if any projects have low scores or slow response times under 'projects checked').
3. Overdue roadmap features or tasks with urgent deadlines.
4. Business/Freelancer Financial Review: Total Revenue vs. Recurring SaaS run rates, and return on investment (ROI) metrics.

Formulate an extensive Markdown report designed beautifully for print or client view (in 'content' field). 
Keep the report structured, detailed, professional without buzzwords. Use headers, analytical tables, and lists.
Also extract a key set of "suggestedActions" in the JSON structure. Group them by standard severity types:
- 'check' (e.g. verifying an integration)
- 'maintain' (e.g. code/uptime maintenance, subscription due soon, tech update)
- 'improve' (e.g. performance optimizations for slow speeds, migration to save hosting money)

Return your evaluation EXACTLY matching the JSON schema.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              content: { type: Type.STRING, description: "Detailed Markdown-formatted analysis for freelance report" },
              suggestedActions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    type: { type: Type.STRING, description: "Must be 'check', 'maintain', or 'improve'" },
                    project: { type: Type.STRING, description: "Name of the target project" },
                    description: { type: Type.STRING, description: "Actionable details about the task" },
                    targetDate: { type: Type.STRING, description: "Suggested due date (YYYY-MM-DD)" }
                  },
                  required: ["type", "project", "description"]
                }
              }
            },
            required: ["title", "content", "suggestedActions"]
          }
        }
      });

      const responseData = JSON.parse(response.text || "{}");
      
      generatedReport = {
        id: `report-${Date.now()}`,
        createdAt: new Date().toISOString().split("T")[0],
        title: responseData.title || `Portfolio Quality & Health Audit`,
        content: responseData.content,
        suggestedActions: responseData.suggestedActions || [],
        financialSummary: {
          totalRevenue: financialSummary.totalRevenue,
          monthlyExpenses: financialSummary.monthlyExpenses,
          netProfitMargin: financialSummary.totalRevenue > 0 
            ? ((financialSummary.totalRevenue - (financialSummary.monthlyExpenses * 12)) / financialSummary.totalRevenue) * 100 
            : 0
        }
      };

    } catch (aiError: any) {
      console.warn("Gemini execution omitted or failed. Generating programmatic fallbacks...", aiError.message);
      
      const reportTitle = `${new Date().toLocaleString('default', { month: 'long' })} Portfolio & Architecture Audit`;
      const netProfit = financialSummary.totalRevenue - (financialSummary.monthlyExpenses * 12);
      
      const suggestedActions: any[] = [];
      let speedWarnings = "";
      let billingWarnings = "";

      projects.forEach((p: any) => {
        if (p.performance?.healthScore < 85) {
          suggestedActions.push({
            type: "improve",
            project: p.name,
            description: `Optimize bundling size & compress media assets. Loading speed index is slow (${p.performance.loadingSpeed}ms).`,
            targetDate: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().split("T")[0]
          });
          speedWarnings += `*   **${p.name}**: Performance health stands at ${p.performance.healthScore}%. Slow paint index of ${p.performance.loadingSpeed}ms.\n`;
        }
        if (p.status === "paused") {
          suggestedActions.push({
            type: "check",
            project: p.name,
            description: `Review service costs. Project status is paused, identify active subscriptions that can be suspended cleanly.`,
            targetDate: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString().split("T")[0]
          });
        }
      });

      subscriptions.forEach((s: any) => {
        const daysToRenewal = Math.ceil((new Date(s.nextPaymentDate).getTime() - Date.now()) / (24 * 3600 * 1000));
        if (s.status === "active" && daysToRenewal >= 0 && daysToRenewal <= 10) {
          suggestedActions.push({
            type: "maintain",
            project: s.projectName || "General",
            description: `Subscription renewal approaching for ${s.name} ($${s.cost}/${s.billingCycle === 'monthly' ? 'mo' : 'yr'}).`,
            targetDate: s.nextPaymentDate
          });
          billingWarnings += `*   **${s.name}** for *${s.projectName}*: Approaching renewal in ${daysToRenewal} days ($${s.cost} due).\n`;
        }
      });

      const content = `
# Operational Diagnostic Ledger Report
*Generated Programmatically (Local Active Relational Mode)*

This automated report provides a structural review of your freelance operations, server metrics, and financial layout based on the registered project profiles.

---

## 1. Financial Health & Spend Analytics
*   **Total Logged Client Revenue:** $${financialSummary.totalRevenue.toLocaleString()}
*   **Active Software Spend Rate:** $${financialSummary.monthlyExpenses.toFixed(2)}/mo ($${(financialSummary.monthlyExpenses * 12).toFixed(2)}/yr)
*   **Net Projected Annual Profit Margin:** ${financialSummary.totalRevenue > 0 ? ((netProfit / financialSummary.totalRevenue) * 100).toFixed(1) : "0.0"}% ($${netProfit.toLocaleString()} net profit over year)

### Spend Breakdown
${subscriptions.length > 0 ? 
  `| Subscription | Expense | Period | Category | Status |\n|:---|:---|:---|:---|:---|\n` + 
  subscriptions.map((s: any) => `| ${s.name} | $${s.cost} | ${s.billingCycle} | ${s.category} | ${s.status} |`).join("\n")
  : "_No subscriptions logged currently._"
}

---

## 2. Infrastructure Health & Performance Auditing
Monitoring active deployment configurations and loading speed indicators:

${speedWarnings || "*   **Status Clean**: All active project deployment endpoints show optimal response times and health indices (>85/100)." }

### Performance Core Directory
| Project | Tech Stack | Health Score | Paint Time | Uptime | Status |
|:---|:---|:---|:---|:---|:---|
${projects.map((p: any) => `| ${p.name} | ${(p.techStack || []).join(", ")} | ${p.performance?.healthScore || 100}% | ${p.performance?.loadingSpeed || 150}ms | ${p.performance?.uptime || 100}% | ${p.status} |`).join("\n")}

---

## 3. Subscription & Billing Vigilance
Reviewing upcoming recurring subscription costs:

${billingWarnings || "*   **Status Clean**: No critical third-party billing events scheduled in the upcoming 10-day cycle."}

---

## 4. Operational Checklist Recommendations
Based on technology audits:
1. **Infrastructure Consolidations**: Review subscriptions attached to inactive or completed projects to reduce monthly cash drains.
2. **Compress Bundle Payloads**: For projects reporting elevated speed latencies, introduce asynchronous loading paradigms to reduce render margins below 400ms.
3. **Task Alignment**: Clean backlog pipelines to preserve clean delivery scopes for client project files.
      `;

      generatedReport = {
        id: `report-programmatic-${Date.now()}`,
        createdAt: new Date().toISOString().split("T")[0],
        title: reportTitle,
        content,
        suggestedActions: suggestedActions.slice(0, 5),
        financialSummary: {
          totalRevenue: financialSummary.totalRevenue,
          monthlyExpenses: financialSummary.monthlyExpenses,
          netProfitMargin: financialSummary.totalRevenue > 0 ? (netProfit / financialSummary.totalRevenue) * 100 : 0
        }
      };
    }

    // Save report directly to database
    if (generatedReport) {
      const d = await getDatabase();
      await d.run(
        `INSERT INTO reports (id, "createdAt", title, content, "suggestedActions", "totalRevenue", "monthlyExpenses", "netProfitMargin")
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          generatedReport.id,
          generatedReport.createdAt,
          generatedReport.title,
          generatedReport.content,
          JSON.stringify(generatedReport.suggestedActions || []),
          Number(generatedReport.financialSummary?.totalRevenue) || 0,
          Number(generatedReport.financialSummary?.monthlyExpenses) || 0,
          Number(generatedReport.financialSummary?.netProfitMargin) || 0
        ]
      );
      res.json(generatedReport);
    } else {
      throw new Error("No report was assembled.");
    }

  } catch (err: any) {
    res.status(500).json({ error: "Failed to compile the report: " + err.message });
  }
});

// Configure Vite or Static server
async function initializeServer() {
  try {
    await getDatabase();
    console.log("Operational database system verified and online.");
  } catch (dbErr: any) {
    console.error("FATAL: Failed to initialize operational database system:", dbErr.message);
  }

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server serving on http://localhost:${PORT}`);
  });
}

initializeServer();
