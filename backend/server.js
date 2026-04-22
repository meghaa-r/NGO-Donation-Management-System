import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import db from "./database.js";

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

/* ---------------------------
   DATABASE CONNECTION CHECK
----------------------------*/
const startServer = async () => {
    try {
        const connection = await db.getConnection();
        console.log("Database connected successfully ✅");
        connection.release();

        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });

    } catch (error) {
        console.log("Database connection failed ❌", error.message);
    }
};

startServer();

/* ---------------------------
   TEST ROUTE
----------------------------*/
app.get('/test', (req, res) => {
    res.json({ message: "Server is working fine 👍" });
});

/* ---------------------------
   DONATION API (EXAMPLE)
----------------------------*/

app.get('/api/donations', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM donar');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching donations' });
    }
});