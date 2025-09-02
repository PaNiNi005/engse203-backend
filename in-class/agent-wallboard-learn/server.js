// server.js 
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(cors());

// In-memory agents
let agents = [
  { code: "A001", name: "Ratjikarn", status: "Available", loginTime: new Date().toISOString() },
  { code: "A002", name: "Alex", status: "Wrap Up", loginTime: new Date().toISOString() },
  { code: "A003", name: "Jeny", status: "Active", loginTime: new Date().toISOString() }
];

const STATUS_MAP = {
  "available": "Available",
  "active": "Active",
  "wrap up": "Wrap Up",
  "wrapup": "Wrap Up",
  "wrap_up": "Wrap Up",
  "not ready": "Not Ready",
  "notready": "Not Ready",
  "offline": "Offline"
};

// Basic routes
app.get('/', (req, res) => res.send('Hello Agent Wallboard!'));
app.get('/health', (req, res) => res.json({ status: 'OK', timestamp: new Date().toISOString() }));

// GET all agents
app.get('/api/agents', (req, res) => {
  res.json({ success: true, data: agents, count: agents.length, timestamp: new Date().toISOString() });
});

// GET agent count
app.get('/api/agents/count', (req, res) => {
  res.json({ success: true, count: agents.length, timestamp: new Date().toISOString() });
});

// GET single agent
app.get('/api/agents/:code', (req, res) => {
  const agent = agents.find(a => a.code === req.params.code);
  if (!agent) return res.status(404).json({ success: false, error: "Agent not found" });
  res.json({ success: true, data: agent });
});

// Dashboard stats
app.get('/api/dashboard/stats', (req, res) => {
  const total = agents.length;
  const stats = {
    available: agents.filter(a => a.status === "Available").length,
    active: agents.filter(a => a.status === "Active").length,
    wrapUp: agents.filter(a => a.status === "Wrap Up").length,
    notReady: agents.filter(a => a.status === "Not Ready").length,
    offline: agents.filter(a => a.status === "Offline").length
  };
  const pct = n => total > 0 ? Math.round((n/total)*100) : 0;
  res.json({ 
    success: true, 
    data: { 
      total, 
      statusBreakdown: {
        available: { count: stats.available, percent: pct(stats.available) },
        active:    { count: stats.active, percent: pct(stats.active) },
        wrapUp:    { count: stats.wrapUp, percent: pct(stats.wrapUp) },
        notReady:  { count: stats.notReady, percent: pct(stats.notReady) },
        offline:   { count: stats.offline, percent: pct(stats.offline) }
      },
      timestamp: new Date().toISOString()
    } 
  });
});

// Change status
app.patch('/api/agents/:code/status', (req, res) => {
  const agent = agents.find(a => a.code === req.params.code);
  if (!agent) return res.status(404).json({ success: false, error: "Agent not found" });

  const raw = (req.body.status || "").toLowerCase().trim();
  const newStatus = STATUS_MAP[raw];
  if (!newStatus) return res.status(400).json({ success:false, error:"Invalid status", validStatuses: Object.values(STATUS_MAP).filter((v,i,a)=>a.indexOf(v)===i) });

  const old = agent.status;
  agent.status = newStatus;
  agent.lastStatusChange = new Date().toISOString();
  res.json({ success:true, message:`Agent ${agent.code} status changed from ${old} to ${newStatus}`, data: agent });
});

// Login
app.post('/api/agents/:code/login', (req, res) => {
  let agent = agents.find(a => a.code === req.params.code);
  if (!agent) {
    agent = { code: req.params.code, name: req.body.name||`Agent ${req.params.code}`, status:"Available", loginTime:new Date().toISOString() };
    agents.push(agent);
  } else {
    if (req.body.name) agent.name = req.body.name;
    agent.status = "Available";
    agent.loginTime = new Date().toISOString();
    delete agent.logoutTime;
  }
  res.json({ success:true, message:`Agent ${agent.code} logged in`, data: agent });
});

// Logout (แก้ไขให้สร้าง agent ใหม่ได้เลย)
app.post('/api/agents/:code/logout', (req, res) => {
  let agent = agents.find(a => a.code === req.params.code);

  // ถ้า agent ยังไม่มีในระบบ ให้สร้างใหม่
  if (!agent) {
    agent = {
      code: req.params.code,
      name: `Agent ${req.params.code}`,
      status: "Offline",
      logoutTime: new Date().toISOString()
    };
    agents.push(agent);
    return res.json({ success:true, message:`Agent ${agent.code} created and logged out`, data: agent });
  }

  // ถ้ามีอยู่แล้ว
  agent.status = "Offline";
  delete agent.loginTime;
  agent.logoutTime = new Date().toISOString();
  res.json({ success:true, message:`Agent ${agent.code} logged out`, data: agent });
});

// Delete agent
app.delete('/api/agents/:code', (req,res)=>{
  const index = agents.findIndex(a=>a.code===req.params.code);
  if(index===-1) return res.status(404).json({success:false,error:"Agent not found"});
  const removed = agents.splice(index,1)[0];
  res.json({success:true,message:`Agent ${removed.code} removed`, data: removed});
});

// List statuses
app.get('/api/statuses', (req,res)=>{
  res.json({success:true,statuses:Object.values(STATUS_MAP).filter((v,i,a)=>a.indexOf(v)===i)});
});

app.listen(PORT,()=>console.log(`Server running on port ${PORT}`));
