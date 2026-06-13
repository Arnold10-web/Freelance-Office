import { Project, Subscription, Task, Course, ProgressLog } from "./types";

export const initialProjects: Project[] = [
  {
    id: "proj-1",
    name: "Aether Fitness",
    description: "A customized client fitness log and community portal for personal trainers. Connects mobile and web workouts.",
    createdAt: "2026-02-15",
    clientName: "Aether Athletic Club",
    paidAmount: 5200,
    techStack: ["React", "Express", "Firebase", "Tailwind CSS"],
    performance: {
      uptime: 99.92,
      loadingSpeed: 280, // MS
      healthScore: 96,
      lastChecked: "2026-06-11T22:30:00Z"
    },
    status: "active"
  },
  {
    id: "proj-2",
    name: "Arcade Battlegrounds",
    description: "A real-time multiplayer arcade matchmaking canvas lobby and tournament scoreboard application.",
    createdAt: "2025-11-10",
    clientName: "Pixel Arcade Guild",
    paidAmount: 3800,
    techStack: ["Vite", "Socket.io", "NodeJS", "Redis"],
    performance: {
      uptime: 98.45,
      loadingSpeed: 890, // MS (Slow paint!)
      healthScore: 72,    // Poor health - needs improvement
      lastChecked: "2026-06-11T22:30:00Z"
    },
    status: "maintenance"
  },
  {
    id: "proj-3",
    name: "Nova SaaS CRM",
    description: "Customer pipeline automation and marketing email CRM template delivered to a logistics agency.",
    createdAt: "2026-04-01",
    clientName: "Nova Shipping Corp",
    paidAmount: 8400,
    techStack: ["Next.js", "PostgreSQL", "Tailwind CSS", "Resend API"],
    performance: {
      uptime: 99.98,
      loadingSpeed: 190, // MS (Excellent)
      healthScore: 99,
      lastChecked: "2026-06-11T22:30:00Z"
    },
    status: "completed"
  },
  {
    id: "proj-4",
    name: "Lingo Safari",
    description: "Kids interactive gamified language flashcards utilizing AI voice synthesis for speech analytics.",
    createdAt: "2026-01-05",
    clientName: "Safari Learning LLC",
    paidAmount: 4100,
    techStack: ["React", "Supabase", "HuggingFace API", "Web Audio"],
    performance: {
      uptime: 100.0,
      loadingSpeed: 420, // MS
      healthScore: 89,
      lastChecked: "2026-06-11T22:30:00Z"
    },
    status: "paused" // Paused but has subscriptions active! Excellent insight for recommendation
  }
];

export const initialSubscriptions: Subscription[] = [
  // Aether Fitness
  {
    id: "sub-1",
    projectId: "proj-1",
    projectName: "Aether Fitness",
    name: "Firebase Spark Plus tier",
    cost: 25,
    billingCycle: "monthly",
    nextPaymentDate: "2026-06-18",
    category: "database",
    url: "https://console.firebase.google.com",
    status: "active"
  },
  {
    id: "sub-2",
    projectId: "proj-1",
    projectName: "Aether Fitness",
    name: "GoDaddy Premium Domain Name",
    cost: 15,
    billingCycle: "yearly",
    nextPaymentDate: "2027-02-15",
    category: "domain",
    url: "https://godaddy.com",
    status: "active"
  },
  // Arcade Battlegrounds
  {
    id: "sub-3",
    projectId: "proj-2",
    projectName: "Arcade Battlegrounds",
    name: "Heroku Server Dynos (Standard-2X)",
    cost: 50,
    billingCycle: "monthly",
    nextPaymentDate: "2026-06-14", // Approaching soon
    category: "hosting",
    url: "https://heroku.com",
    status: "active"
  },
  {
    id: "sub-4",
    projectId: "proj-2",
    projectName: "Arcade Battlegrounds",
    name: "Upstash Redis Cloud managed database",
    cost: 19,
    billingCycle: "monthly",
    nextPaymentDate: "2026-06-25",
    category: "database",
    url: "https://upstash.com",
    status: "active"
  },
  // Nova SaaS CRM
  {
    id: "sub-5",
    projectId: "proj-3",
    projectName: "Nova SaaS CRM",
    name: "Vercel Web Pro Hosting Plan",
    cost: 20,
    billingCycle: "monthly",
    nextPaymentDate: "2026-07-01",
    category: "hosting",
    url: "https://vercel.com",
    status: "active"
  },
  {
    id: "sub-6",
    projectId: "proj-3",
    projectName: "Nova SaaS CRM",
    name: "Supabase Dedicated db.m6 Instances",
    cost: 29,
    billingCycle: "monthly",
    nextPaymentDate: "2026-06-29",
    category: "database",
    url: "https://supabase.com",
    status: "active"
  },
  {
    id: "sub-7",
    projectId: "proj-3",
    projectName: "Nova SaaS CRM",
    name: "Resend Email Broadcast Limit Plan",
    cost: 19,
    billingCycle: "monthly",
    nextPaymentDate: "2026-06-20",
    category: "email",
    url: "https://resend.com",
    status: "active"
  },
  // Lingo Safari (Paused project with ACTIVE subs - perfect optimization target)
  {
    id: "sub-8",
    projectId: "proj-4",
    projectName: "Lingo Safari",
    name: "OpenAI Token Subscription Allowance",
    cost: 45,
    billingCycle: "monthly",
    nextPaymentDate: "2026-06-15", // Approaches billing while product has paused operations
    category: "api",
    url: "https://openai.com",
    status: "active"
  },
  {
    id: "sub-9",
    projectId: "proj-4",
    projectName: "Lingo Safari",
    name: "Vercel Hobby Premium Domain Redirect",
    cost: 12,
    billingCycle: "yearly",
    nextPaymentDate: "2026-08-05",
    category: "domain",
    url: "https://vercel.com",
    status: "active"
  }
];

export const initialTasks: Task[] = [
  // Aether Fitness
  {
    id: "task-1",
    projectId: "proj-1",
    projectName: "Aether Fitness",
    title: "Configure Stripe webhook handler for billing syncing",
    status: "todo",
    priority: "medium",
    dueDate: "2026-06-25"
  },
  {
    id: "task-2",
    projectId: "proj-1",
    projectName: "Aether Fitness",
    title: "Refactor workout feed to paginate loading images",
    status: "in_progress",
    priority: "high",
    dueDate: "2026-06-16"
  },
  // Arcade Battlegrounds
  {
    id: "task-3",
    projectId: "proj-2",
    projectName: "Arcade Battlegrounds",
    title: "Introduce gzip compression to sockets for slower clients",
    status: "todo",
    priority: "high",
    dueDate: "2026-06-15"
  },
  {
    id: "task-4",
    projectId: "proj-2",
    projectName: "Arcade Battlegrounds",
    title: "Audit Redis key expiration flags to purge stale rooms",
    status: "completed",
    priority: "medium",
    dueDate: "2026-06-10"
  },
  // Nova SaaS CRM
  {
    id: "task-5",
    projectId: "proj-3",
    projectName: "Nova SaaS CRM",
    title: "Run database indices review on client interaction tables",
    status: "todo",
    priority: "low",
    dueDate: "2026-07-10"
  },
  // Lingo Safari
  {
    id: "task-6",
    projectId: "proj-4",
    projectName: "Lingo Safari",
    title: "Disable OpenAI endpoint triggers while application is suspended",
    status: "todo",
    priority: "high", // Critical task to save cost
    dueDate: "2026-06-14"
  }
];

export const initialCourses: Course[] = [
  {
    id: "course-1",
    name: "Advanced Machine Learning Specialization",
    provider: "Coursera",
    targetHours: 40,
    completedHours: 15,
    status: "active",
    createdAt: "2026-05-10"
  },
  {
    id: "course-2",
    name: "Full-Stack Web Development Boot Camp",
    provider: "Udemy",
    targetHours: 60,
    completedHours: 60,
    status: "completed",
    createdAt: "2026-01-20"
  },
  {
    id: "course-3",
    name: "System Design & Distributed Architectures",
    provider: "Self-Taught & Tech RFCs",
    targetHours: 20,
    completedHours: 8,
    status: "active",
    createdAt: "2026-05-25"
  }
];

export const initialProgressLogs: ProgressLog[] = [
  {
    id: "log-1",
    date: "2026-06-12",
    targetId: "proj-1",
    targetType: "project",
    targetName: "Aether Fitness",
    hoursSpent: 2,
    summary: "Refactored workout feed feed paginate images and tested Stripe checkout webhook",
    accomplishments: [
      "Added Pagination logic in the backend controller files",
      "Fixed metadata mapping inside standard webhook state parsers",
      "Created dynamic visual loaders matching standard Tailwind specs"
    ],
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
    accomplishments: [
      "Completed Backprop math calculations on whiteboard",
      "Successfully built a 3-layer neural network from scratch in tensor",
      "Aced Coursera intermediate week-3 assessment with full tier points"
    ],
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
    accomplishments: [
      "Wrote custom clean interval matching battle arena rooms",
      "Reduced CPU spiking by 15% during simulation matchmakers"
    ],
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
    accomplishments: [
      "Summarized write-through vs write-behind optimization pathways",
      "Analyzed standard fallback indices in distributed DB setups"
    ],
    productivityRating: 3
  }
];

