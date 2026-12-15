const express=require("express");
const session=require("express-session");
const bcrypt=require("bcryptjs");
const Database=require("better-sqlite3");
const path=require("path"),fs=require("fs");
const app=express(),PORT=process.env.PORT||3000;
const dataDir=path.join(__dirname,"data");if(!fs.existsSync(dataDir))fs.mkdirSync(dataDir);
const db=new Database(path.join(dataDir,"asma_cybersec.sqlite"));db.pragma("journal_mode=WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,email TEXT NOT NULL UNIQUE,password_hash TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'client',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS services(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,description TEXT NOT NULL,active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS bookings(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,service_id INTEGER NOT NULL,preferred_date TEXT NOT NULL,message TEXT DEFAULT '',status TEXT NOT NULL DEFAULT 'Pending',created_at TEXT DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id),FOREIGN KEY(service_id) REFERENCES services(id));`);
if(!db.prepare("SELECT COUNT(*) n FROM services").get().n){const add=db.prepare("INSERT INTO services(name,description) VALUES(?,?)");[
["Security Assessment","Review your digital environment and identify common security weaknesses."],
["Network Security","Guidance to strengthen network configuration and access controls."],
["Data Protection","Improve safer storage, backup, and information access practices."],
["Cyber Awareness","Practical awareness about phishing, passwords, and safer browsing."],
["Website Security","Review basic website security practices and improvement areas."],
["Security Consulting","Build a practical security roadmap for your project or organization."]
].forEach(x=>add.run(...x))}
const adminEmail=process.env.ADMIN_EMAIL||"admin@asmacybersec.local",adminPassword=process.env.ADMIN_PASSWORD||"ChangeMe123!";
if(!db.prepare("SELECT id FROM users WHERE email=?").get(adminEmail)){db.prepare("INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,'admin')").run(process.env.ADMIN_NAME||"Asma",adminEmail,bcrypt.hashSync(adminPassword,12))}
app.use(express.json());app.use(express.urlencoded({extended:true}));
app.use(session({secret:process.env.SESSION_SECRET||"development-only-change-this-secret",resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:"lax",secure:false,maxAge:8*60*60*1000}}));
app.use(express.static(__dirname));
const me=req=>req.session.userId?db.prepare("SELECT id,name,email,role FROM users WHERE id=?").get(req.session.userId):null;
const auth=(req,res,next)=>me(req)?next():res.status(401).json({error:"Please log in first."});
const admin=(req,res,next)=>me(req)?.role==="admin"?next():res.status(403).json({error:"Admin access required."});
app.get("/api/me",(req,res)=>res.json({user:me(req)||null}));
app.post("/api/register",(req,res)=>{const name=String(req.body.name||"").trim(),email=String(req.body.email||"").trim().toLowerCase(),password=String(req.body.password||"");if(name.length<2||! /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)||password.length<8)return res.status(400).json({error:"Enter a valid name, email, and password (8+ characters)."});try{const r=db.prepare("INSERT INTO users(name,email,password_hash) VALUES(?,?,?)").run(name,email,bcrypt.hashSync(password,12));req.session.userId=r.lastInsertRowid;res.json({user:me(req)})}catch{res.status(409).json({error:"This email is already registered."})}});
app.post("/api/login",(req,res)=>{const email=String(req.body.email||"").trim().toLowerCase(),password=String(req.body.password||""),u=db.prepare("SELECT * FROM users WHERE email=?").get(email);if(!u||!bcrypt.compareSync(password,u.password_hash))return res.status(401).json({error:"Email or password is incorrect."});req.session.userId=u.id;res.json({user:me(req)})});
app.post("/api/logout",(req,res)=>req.session.destroy(()=>res.json({message:"Logged out"})));
app.get("/api/services",(req,res)=>res.json(db.prepare("SELECT id,name,description FROM services WHERE active=1 ORDER BY id").all()));
app.post("/api/bookings",auth,(req,res)=>{const sid=Number(req.body.serviceId),date=String(req.body.preferredDate||""),msg=String(req.body.message||"").trim().slice(0,1500);if(!db.prepare("SELECT id FROM services WHERE id=? AND active=1").get(sid)||! /^\\d{4}-\\d{2}-\\d{2}$/.test(date))return res.status(400).json({error:"Choose a service and valid date."});const r=db.prepare("INSERT INTO bookings(user_id,service_id,preferred_date,message) VALUES(?,?,?,?)").run(req.session.userId,sid,date,msg);res.json({bookingId:r.lastInsertRowid})});
app.get("/api/my-bookings",auth,(req,res)=>res.json(db.prepare("SELECT b.id,s.name service,b.preferred_date preferredDate,b.status,b.message FROM bookings b JOIN services s ON s.id=b.service_id WHERE b.user_id=? ORDER BY b.id DESC").all(req.session.userId)));
app.get("/api/admin/summary",admin,(req,res)=>res.json({users:db.prepare("SELECT COUNT(*) n FROM users WHERE role='client'").get().n,bookings:db.prepare("SELECT COUNT(*) n FROM bookings").get().n,pending:db.prepare("SELECT COUNT(*) n FROM bookings WHERE status='Pending'").get().n,services:db.prepare("SELECT COUNT(*) n FROM services WHERE active=1").get().n}));
app.get("/api/admin/bookings",admin,(req,res)=>res.json(db.prepare("SELECT b.id,u.name client,u.email,s.name service,b.preferred_date preferredDate,b.status,b.message FROM bookings b JOIN users u ON u.id=b.user_id JOIN services s ON s.id=b.service_id ORDER BY b.id DESC").all()));
app.patch("/api/admin/bookings/:id",admin,(req,res)=>{const status=String(req.body.status||"");if(!["Pending","Confirmed","Completed","Cancelled"].includes(status))return res.status(400).json({error:"Invalid status"});const r=db.prepare("UPDATE bookings SET status=? WHERE id=?").run(status,Number(req.params.id));if(!r.changes)return res.status(404).json({error:"Booking not found"});res.json({message:"Updated"})});
app.post("/api/admin/services",admin,(req,res)=>{const name=String(req.body.name||"").trim(),description=String(req.body.description||"").trim();if(name.length<2||description.length<5)return res.status(400).json({error:"Enter a service name and description"});const r=db.prepare("INSERT INTO services(name,description) VALUES(?,?)").run(name,description);res.json({id:r.lastInsertRowid})});
app.delete("/api/admin/services/:id",admin,(req,res)=>{const r=db.prepare("UPDATE services SET active=0 WHERE id=?").run(Number(req.params.id));if(!r.changes)return res.status(404).json({error:"Service not found"});res.json({message:"Removed"})});
app.listen(PORT,()=>console.log(`ASMA CYBERSEC running at http://localhost:${PORT}`));
