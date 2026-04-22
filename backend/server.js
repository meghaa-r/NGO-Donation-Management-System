import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { db } from "./database.js";

dotenv.config();

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

/* =========================
   TEST ROUTE
========================= */
app.get("/", (req, res) => {
  res.send("NGO Management System API 🚀");
});



/* ======================================================
   📌 DONATIONS
====================================================== */

// GET
app.get("/api/donations", (req, res) => {
  db.query("SELECT * FROM donations", (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});

// POST
app.post("/api/donations", (req, res) => {
  const { donor_name, amount, purpose } = req.body;

  const sql =
    "INSERT INTO donations (donor_name, amount, purpose) VALUES (?, ?, ?)";

  db.query(sql, [donor_name, amount, purpose], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Donation added ✅" });
  });
});

// PUT
app.put("/api/donations/:id", (req, res) => {
  const { donor_name, amount, purpose } = req.body;

  const sql =
    "UPDATE donations SET donor_name=?, amount=?, purpose=? WHERE id=?";

  db.query(sql, [donor_name, amount, purpose, req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Donation updated ✅" });
  });
});

// DELETE
app.delete("/api/donations/:id", (req, res) => {
  db.query("DELETE FROM donations WHERE id=?", [req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Donation deleted ✅" });
  });
});



/* ======================================================
   📌 CAMPAIGNS
====================================================== */

// GET
app.get("/api/campaigns", (req, res) => {
  db.query("SELECT * FROM campaigns", (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});

// POST
app.post("/api/campaigns", (req, res) => {
  const { name, goal, status } = req.body;

  const sql =
    "INSERT INTO campaigns (name, goal, status) VALUES (?, ?, ?)";

  db.query(sql, [name, goal, status], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Campaign added ✅" });
  });
});

// PUT
app.put("/api/campaigns/:id", (req, res) => {
  const { name, goal, status } = req.body;

  const sql =
    "UPDATE campaigns SET name=?, goal=?, status=? WHERE id=?";

  db.query(sql, [name, goal, status, req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Campaign updated ✅" });
  });
});

// DELETE
app.delete("/api/campaigns/:id", (req, res) => {
  db.query("DELETE FROM campaigns WHERE id=?", [req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Campaign deleted ✅" });
  });
});



/* ======================================================
   📌 VOLUNTEERS
====================================================== */

// GET
app.get("/api/volunteers", (req, res) => {
  db.query("SELECT * FROM volunteers", (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});

// POST
app.post("/api/volunteers", (req, res) => {
  const { name, contact, role } = req.body;

  const sql =
    "INSERT INTO volunteers (name, contact, role) VALUES (?, ?, ?)";

  db.query(sql, [name, contact, role], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Volunteer added ✅" });
  });
});

// PUT
app.put("/api/volunteers/:id", (req, res) => {
  const { name, contact, role } = req.body;

  const sql =
    "UPDATE volunteers SET name=?, contact=?, role=? WHERE id=?";

  db.query(sql, [name, contact, role, req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Volunteer updated ✅" });
  });
});

// DELETE
app.delete("/api/volunteers/:id", (req, res) => {
  db.query("DELETE FROM volunteers WHERE id=?", [req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Volunteer deleted ✅" });
  });
});



/* ======================================================
   📌 RECIPIENTS / RECEIPTS
====================================================== */

// GET
app.get("/api/recipients", (req, res) => {
  db.query("SELECT * FROM recipients", (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});

// POST
app.post("/api/recipients", (req, res) => {
  const { name, help_type, status } = req.body;

  const sql =
    "INSERT INTO recipients (name, help_type, status) VALUES (?, ?, ?)";

  db.query(sql, [name, help_type, status], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Recipient added ✅" });
  });
});

// PUT
app.put("/api/recipients/:id", (req, res) => {
  const { name, help_type, status } = req.body;

  const sql =
    "UPDATE recipients SET name=?, help_type=?, status=? WHERE id=?";

  db.query(sql, [name, help_type, status, req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Recipient updated ✅" });
  });
});

// DELETE
app.delete("/api/recipients/:id", (req, res) => {
  db.query("DELETE FROM recipients WHERE id=?", [req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Recipient deleted ✅" });
  });
});



/* ======================================================
   START SERVER
====================================================== */
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});