// backend/server.js
import express from 'express';
import mysql from 'mysql2/promise';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();
const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// --- DATABASE CONNECTION ---
// Use the credentials from your .env file
const pool = mysql.createPool({
    host: process.env.HOST,
    user: process.env.USER,
    password: process.env.PASSWORD,
    database: process.env.DATABASE
});

// --- API Endpoints Go Here ---
// Example: app.post('/api/donations', ...);
// --- API ENDPOINTS ---

// POST endpoint to add a new donation
// POST endpoint to add a new donation
app.post('/api/donations', async (req, res) => {
    
    // 1. Get all data from request
    const { name, address, amount, paymentMethod, email, phone } = req.body;

    // 2. Validate data
    if (!name || !address || !amount || !paymentMethod || !email || !phone) {
        return res.status(400).json({ message: 'All fields are required.' });
    }

    let connection; // Declare connection outside try block
    try {
        // 3. Get a connection from the pool
        connection = await pool.getConnection();
        
        // 4. --- NEW --- Get a random volunteer ID
        const [volRows] = await connection.query('SELECT vol_id FROM volunteer ORDER BY RAND() LIMIT 1');
        
        if (volRows.length === 0) {
            // This happens if your volunteer table is empty
            return res.status(500).json({ message: 'Cannot assign donation: No volunteers found.' });
        }
        const randomVolId = volRows[0].vol_id;

        // 5. Start a transaction
        await connection.beginTransaction();

        // 6. Insert into the main 'donar' table
        const donarSql = 'INSERT INTO donar (Don_name, Don_Address, don_amount, `Mode of Donation`) VALUES (?, ?, ?, ?)';
        const [donarResult] = await connection.query(donarSql, [name, address, amount, paymentMethod]);

        // 7. Get the ID of the new donor
        const newDonorId = donarResult.insertId;

        // 8. Insert into the 'donor_contact' table
        const contactSql = 'INSERT INTO donor_contact (Donar_ID, Donar_contact_no, Donar_email_ID) VALUES (?, ?, ?)';
        await connection.query(contactSql, [newDonorId, phone, email]);

        // 9. --- NEW --- Insert into the 'donation' table
        // We use CURDATE() to get the current date
        const donationSql = 'INSERT INTO donation (Don_Date, Don_Amount, Donar_ID, Vol_Id) VALUES (CURDATE(), ?, ?, ?)';
        await connection.query(donationSql, [amount, newDonorId, randomVolId]);

        // 10. If all queries succeeded, commit the transaction
        await connection.commit();

        // 11. Send success response
        res.status(201).json({ message: `Thank you ${name} for donating ₹${amount}!` });

    } catch (error) {
        // 12. If any error occurred, roll back the transaction
        if (connection) {
            await connection.rollback();
        }
        console.error('Error saving donation:', error);
        res.status(500).json({ message: 'Server error. Could not save donation.' });
    } finally {
        // 13. Always release the connection back to the pool
        if (connection) {
            connection.release();
        }
    }
});

// GET endpoint to retrieve all donations
app.get('/api/donations', async (req, res) => {
    try {
        const sql = 'SELECT * FROM donar'; 
        const [rows] = await pool.query(sql);

        res.status(200).json(rows);

    } catch (error) { // <-- THE FIX IS HERE: Added the opening curly brace
        console.error('Error fetching donations:', error);
        res.status(500).json({ message: 'Server error. Could not fetch donations.' });
    }
});
// GET endpoint to get top 5 donors
app.get('/api/donations/top-donors', async (req, res) => {
    try {
        const sql = `
            SELECT Don_name, SUM(don_amount) as totalDonated 
            FROM donar 
            GROUP BY Don_name 
            ORDER BY totalDonated DESC 
            LIMIT 5
        `;
        const [rows] = await pool.query(sql);
        res.status(200).json(rows);
    } catch (error) {
        console.error('Error fetching top donors:', error);
        res.status(500).json({ message: 'Server error. Could not fetch stats.' });
    }
});

//_File: server.js_
//_File: server.js_

// ... (keep all existing code) ...

// GET endpoint to retrieve all donation

// --- ADD THIS NEW ENDPOINT ---
// GET endpoint to retrieve the SUM of all donations
app.get('/api/donations/total', async (req, res) => {
    try {
        const sql = 'SELECT SUM(don_amount) AS total FROM donar';
        const [rows] = await pool.query(sql);

        // If rows[0].total is null (no donations yet), default to 0
        const total = rows[0].total || 0; 
        
        res.status(200).json({ total: total });

    } catch (error) {
        console.error('Error fetching total donations:', error);
        res.status(500).json({ message: 'Server error. Could not fetch total.' });
    }
});



// --- ADD ALL THE NEW CODE BELOW ---

// GET endpoint to retrieve a SINGLE donation by ID
app.get('/api/donations/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const sql = 'SELECT * FROM donar WHERE donar_id = ?';
        const [rows] = await pool.query(sql, [id]);

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Donation not found.' });
        }
        res.status(200).json(rows[0]); // Send back the single donation object

    } catch (error) {
        console.error('Error fetching single donation:', error);
        res.status(500).json({ message: 'Server error. Could not fetch donation.' });
    }
});

// GET endpoint to SEARCH donations by name
app.get('/api/donations/search/:name', async (req, res) => {
    try {
        const { name } = req.params;
        const sql = 'SELECT * FROM donar WHERE Don_name LIKE ?';
        const [rows] = await pool.query(sql, [`%${name}%`]); // Use LIKE for partial matching
        
        res.status(200).json(rows);

    } catch (error) {
        console.error('Error searching donations:', error);
        res.status(500).json({ message: 'Server error. Could not search donations.' });
    }
});


// PUT endpoint to UPDATE a donation
app.put('/api/donations/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, address, amount, paymentMethod } = req.body;

        if (!name || !address || !amount || !paymentMethod) {
            return res.status(400).json({ message: 'All fields are required.' });
        }

        const sql = 'UPDATE donar SET Don_name = ?, Don_Address = ?, don_amount = ?, `Mode of Donation` = ? WHERE donar_id = ?';
        
        const [result] = await pool.query(sql, [name, address, amount, paymentMethod, id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Donation not found.' });
        }

        res.status(200).json({ message: `Donation ID ${id} updated successfully!` });

    } catch (error) {
        console.error('Error updating donation:', error);
        res.status(500).json({ message: 'Server error. Could not update donation.' });
    }
});

// DELETE endpoint to DELETE a donation
app.delete('/api/donations/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const sql = 'DELETE FROM donar WHERE donar_id = ?';
        
        const [result] = await pool.query(sql, [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Donation not found.' });
        }

        res.status(200).json({ message: 'Donation deleted successfully.' });

    } catch (error) {
        console.error('Error deleting donation:', error);
        res.status(500).json({ message: 'Server error. Could not delete donation.' });
    }
});



// ... (all your existing donor endpoints) ...

// ------------------------------------
// --- VOLUNTEER API ENDPOINTS ---
// ------------------------------------

// POST /api/volunteers (Create new volunteer + contact)
app.post('/api/volunteers', async (req, res) => {
    const { fName, mName, lName, dob, age, email, phone } = req.body;

    if (!fName || !dob || !age || !email || !phone) {
        return res.status(400).json({ message: 'All fields are required.' });
    }

    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        // Insert into volunteer table
        const volSql = 'INSERT INTO volunteer (F_Name, M_Name, L_Name, DOB, Age) VALUES (?, ?, ?, ?, ?)';
        const [volResult] = await connection.query(volSql, [fName, mName || null, lName|| null, dob, age]);
        
        const newVolId = volResult.insertId;

        // Insert into volunteer_contact table
        const contactSql = 'INSERT INTO volunteer_contact (Vol_ID, Vol_contact_no, Vol_email_id) VALUES (?, ?, ?)';
        await connection.query(contactSql, [newVolId, phone, email]);

        await connection.commit();
        res.status(201).json({ message: `Thank you ${fName} ${lName} for volunteering!` });

    } catch (error) {
        if (connection) await connection.rollback();
        console.error('Error saving volunteer:', error);
        res.status(500).json({ message: 'Server error. Could not save volunteer.' });
    } finally {
        if (connection) connection.release();
    }
});

// GET /api/volunteers (Read all volunteers with contact info)
app.get('/api/volunteers', async (req, res) => {
    try {
        // Use a LEFT JOIN to get info from both tables
        const sql = `
            SELECT v.vol_id, v.F_Name, v.M_Name, v.L_Name, v.DOB, v.Age, 
                   vc.Vol_contact_no, vc.Vol_email_id
            FROM volunteer v
            LEFT JOIN volunteer_contact vc ON v.vol_id = vc.Vol_ID
            ORDER BY v.vol_id DESC
        `;
        const [rows] = await pool.query(sql);
        res.status(200).json(rows);
    } catch (error) {
        console.error('Error fetching volunteers:', error);
        res.status(500).json({ message: 'Server error. Could not fetch volunteers.' });
    }
});

// GET /api/volunteers/:id (Read one volunteer)
app.get('/api/volunteers/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const sql = `
            SELECT v.vol_id, v.F_Name, v.M_Name, v.L_Name, v.DOB, v.Age, 
                   vc.Vol_contact_no, vc.Vol_email_id
            FROM volunteer v
            LEFT JOIN volunteer_contact vc ON v.vol_id = vc.Vol_ID
            WHERE v.vol_id = ?
        `;
        const [rows] = await pool.query(sql, [id]);
        if (rows.length === 0) {
            return res.status(404).json({ message: 'Volunteer not found.' });
        }
        res.status(200).json(rows[0]);
    } catch (error) {
        console.error('Error fetching single volunteer:', error);
        res.status(500).json({ message: 'Server error. Could not fetch volunteer.' });
    }
});

// GET /api/volunteers/search/:name (Search volunteers)
app.get('/api/volunteers/search/:name', async (req, res) => {
    try {
        const { name } = req.params;
        const sql = `
            SELECT v.vol_id, v.F_Name, v.M_Name, v.L_Name, v.DOB, v.Age, 
                   vc.Vol_contact_no, vc.Vol_email_id
            FROM volunteer v
            LEFT JOIN volunteer_contact vc ON v.vol_id = vc.Vol_ID
            WHERE v.F_Name LIKE ? OR v.L_Name LIKE ?
        `;
        const searchTerm = `%${name}%`;
        const [rows] = await pool.query(sql, [searchTerm, searchTerm]);
        res.status(200).json(rows);
    } catch (error) {
        console.error('Error searching volunteers:', error);
        res.status(500).json({ message: 'Server error. Could not search volunteers.' });
    }
});

// PUT /api/volunteers/:id (Update volunteer)
app.put('/api/volunteers/:id', async (req, res) => {
    const { id } = req.params;
    const { fName, mName, lName, dob, age, email, phone } = req.body;

    if (!fName || !lName || !dob || !age || !email || !phone) {
        return res.status(400).json({ message: 'All fields are required.' });
    }

    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        // Update volunteer table
        const volSql = 'UPDATE volunteer SET F_Name = ?, M_Name = ?, L_Name = ?, DOB = ?, Age = ? WHERE vol_id = ?';
        await connection.query(volSql, [fName, mName || null, lName, dob, age, id]);
        
        // Update volunteer_contact table
        const contactSql = 'UPDATE volunteer_contact SET Vol_contact_no = ?, Vol_email_id = ? WHERE Vol_ID = ?';
        await connection.query(contactSql, [phone, email, id]);

        await connection.commit();
        res.status(200).json({ message: `Volunteer ID ${id} updated successfully!` });

    } catch (error) {
        if (connection) await connection.rollback();
        console.error('Error updating volunteer:', error);
        res.status(500).json({ message: 'Server error. Could not update volunteer.' });
    } finally {
        if (connection) connection.release();
    }
});

// DELETE /api/volunteers/:id (Delete volunteer)
// Because of 'ON DELETE CASCADE', deleting from 'volunteer' will also delete from 'volunteer_contact'
app.delete('/api/volunteers/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const sql = 'DELETE FROM volunteer WHERE vol_id = ?';
        const [result] = await pool.query(sql, [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Volunteer not found.' });
        }
        res.status(200).json({ message: 'Volunteer deleted successfully.' });
    } catch (error) {
        console.error('Error deleting volunteer:', error);
        res.status(500).json({ message: 'Server error. Could not delete volunteer.' });
    }
});

// -------------------------------------------------
// --- NEW: RECIPIENT & CONTACT API ROUTES ---
// -------------------------------------------------

// 1. ADD NEW RECIPIENT (with contact in a transaction)
// This is the special endpoint for your 'Add New Recipient' form
app.post('/api/recipients/with-contact', async (req, res) => {
    const { name, address, phone, email } = req.body;

    if (!name || !address || !phone || !email) {
        return res.status(400).json({ message: 'All fields are required.' });
    }

    let connection;
    try {
        // Get a connection from the pool
        connection = await pool.getConnection(); // <-- FIXED
        
        // Start a transaction
        await connection.beginTransaction();

        // 1. Insert into Recipient table
        const [recipientResult] = await connection.execute(
            'INSERT INTO Recipients (Rec_Name, Rec_Address) VALUES (?, ?)',
            [name, address]
        );

        const newRecipientId = recipientResult.insertId;

        // 2. Insert into Recipient_Contact_Details table
        // We assume the first contact added has Rec_contact_ID = 1
        await connection.execute(
            'INSERT INTO Recipients_Contact (Rec_ID, Rec_contact_ID, Rec_contact_no, Rec_email_id) VALUES (?, ?, ?, ?)',
            [newRecipientId, 1, phone, email]
        );

        // If both inserts succeed, commit the transaction
        await connection.commit();
        
        res.status(201).json({ message: 'Recipient and contact added successfully!', id: newRecipientId });

    } catch (error) {
        // If an error occurs, roll back the transaction
        if (connection) {
            await connection.rollback();
        }
        console.error('Transaction Error:', error);
        res.status(500).json({ message: 'Failed to add recipient. Database error.', error: error.message });
    } finally {
        // Always release the connection back to the pool
        if (connection) {
            connection.release();
        }
    }
});

// 2. GET ALL RECIPIENTS
app.get('/api/recipients', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM Recipients ORDER BY Rec_ID'); // <-- FIXED
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching recipients', error: error.message });
    }
});

// 3. GET A SINGLE RECIPIENT
app.get('/api/recipients/:id', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM Recipients WHERE Rec_ID = ?', [req.params.id]); // <-- FIXED
        if (rows.length === 0) {
            return res.status(404).json({ message: 'Recipient not found' });
        }
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching recipient', error: error.message });
    }
});

// 4. SEARCH RECIPIENTS (by name)
app.get('/api/recipients/search/:term', async (req, res) => {
    try {
        const searchTerm = `%${req.params.term}%`;
        const [rows] = await pool.query('SELECT * FROM Recipients WHERE Rec_Name LIKE ?', [searchTerm]); // <-- FIXED
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Error searching recipients', error: error.message });
    }
});

// 5. UPDATE A RECIPIENT
app.put('/api/recipients/:id', async (req, res) => {
    const { name, address, vol_id } = req.body;
    const { id } = req.params;
    try {
        await pool.execute( // <-- FIXED
            'UPDATE Recipients SET Rec_Name = ?, Rec_Address = ?, vol_id = ? WHERE Rec_ID = ?',
            [name, address, vol_id || null, id] // Use null if vol_id is empty
        );
        res.json({ message: 'Recipient updated successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error updating recipient', error: error.message });
    }
});

// 6. DELETE A RECIPIENT
// Note: This works best if your Recipient_Contact_Details.Rec_ID has an 'ON DELETE CASCADE' foreign key.
app.delete('/api/recipients/:id', async (req, res) => {
    try {
        await pool.execute('DELETE FROM Recipients WHERE Rec_ID = ?', [req.params.id]); // <-- FIXED
        res.json({ message: 'Recipient deleted successfully' });
    } catch (error) {
        // Handle foreign key constraint error if cascade is not set
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(400).json({ message: 'Cannot delete recipient. Please delete their contact details first.' });
        }
        res.status(500).json({ message: 'Error deleting recipient', error: error.message });
    }
});

// 7. ASSIGN VOLUNTEERS RANDOMLY
// 7. ASSIGN VOLUNTEERS RANDOMLY (FIXED)
app.post('/api/assign-random', async (req, res) => {
    let connection;
    try {
        connection = await pool.getConnection(); // Use your 'pool' variable
        await connection.beginTransaction();

        // 1. Get all available volunteer IDs
        const [volunteers] = await connection.query('SELECT vol_id FROM volunteer');
        if (volunteers.length === 0) {
            await connection.rollback();
            return res.status(400).json({ message: 'No volunteers available to assign.' });
        }
        const vol_ids = volunteers.map(v => v.vol_id);

        // 2. Get all recipient IDs
        const [recipientsResult] = await connection.query('SELECT Rec_ID FROM recipients');
        if (recipientsResult.length === 0) {
            await connection.rollback();
            return res.status(400).json({ message: 'No recipients found.' });
        }

        // 3. Loop and create an update query for each recipient
        let updatePromises = recipientsResult.map(recipient => {
            // Pick a random volunteer ID from the list
            const randomVolId = vol_ids[Math.floor(Math.random() * vol_ids.length)];
            
            return connection.execute(
                'UPDATE recipients SET vol_id = ? WHERE Rec_ID = ?',
                [randomVolId, recipient.Rec_ID]
            );
        });
        
        // Wait for all the update queries to finish
        await Promise.all(updatePromises);
        
        // If all successful, commit the transaction
        await connection.commit();
        res.json({ message: `Successfully assigned volunteers to ${recipientsResult.length} recipients.` });

    } catch (error) {
        if (connection) await connection.rollback(); // Rollback on error
        console.error('Error assigning volunteers:', error);
        res.status(500).json({ message: 'Error assigning volunteers', error: error.message });
    } finally {
        if (connection) connection.release(); // Always release connection
    }
});


// ---------------------------------------------
// --- RECIPIENT CONTACTS API ROUTES ---
// ---------------------------------------------

// 8. GET ALL RECIPIENT CONTACTS
app.get('/api/recipient-contacts', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM Recipients_Contact ORDER BY Rec_ID, Rec_contact_ID'); // <-- FIXED
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching contacts', error: error.message });
    }
});

// 9. GET A SINGLE RECIPIENT CONTACT (by composite key)
app.get('/api/recipient-contacts/:rec_id/:contact_id', async (req, res) => {
    const { rec_id, contact_id } = req.params;
    try {
        const [rows] = await pool.query( // <-- FIXED
            'SELECT * FROM Recipients_Contact WHERE Rec_ID = ? AND Rec_contact_ID = ?',
            [rec_id, contact_id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ message: 'Contact not found' });
        }
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching contact', error: error.message });
    }
});

// 10. SEARCH RECIPIENT CONTACTS (by Recipient ID)
app.get('/api/recipient-contacts/search/:term', async (req, res) => {
    try {
        // Assuming search by Rec_ID
        const [rows] = await pool.query('SELECT * FROM Recipients_Contact WHERE Rec_ID = ?', [req.params.term]); // <-- FIXED
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Error searching contacts', error: error.message });
    }
});

// 11. UPDATE A RECIPIENT CONTACT
app.put('/api/recipient-contacts/:rec_id/:contact_id', async (req, res) => {
    const { contact_no, email } = req.body;
    const { rec_id, contact_id } = req.params;
    try {
        await pool.execute( // <-- FIXED
            'UPDATE Recipients_Contact SET Rec_contact_no = ?, Rec_email_id = ? WHERE Rec_ID = ? AND Rec_contact_ID = ?',
            [contact_no, email, rec_id, contact_id]
        );
        res.json({ message: 'Contact updated successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error updating contact', error: error.message });
    }
});

// 12. DELETE A RECIPIENT CONTACT
app.delete('/api/recipient-contacts/:rec_id/:contact_id', async (req, res) => {
    const { rec_id, contact_id } = req.params;
    try {
        await pool.execute( // <-- FIXED
            'DELETE FROM Recipients_Contact WHERE Rec_ID = ? AND Rec_contact_ID = ?',
            [rec_id, contact_id]
        );
        res.json({ message: 'Contact deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting contact', error: error.message });
    }
});

// ------------------------------------
// --- CAMPAIGN API ENDPOINTS ---
// ------------------------------------

// GET /api/campaigns (Read all)
app.get('/api/campaigns', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM Campaign ORDER BY Camp_Date DESC');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching campaigns', error: error.message });
    }
});

// GET /api/campaigns/:id (Read one)
app.get('/api/campaigns/:id', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM Campaign WHERE Camp_ID = ?', [req.params.id]);
        if (rows.length === 0) {
            return res.status(404).json({ message: 'Campaign not found' });
        }
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching campaign', error: error.message });
    }
});

// POST /api/campaigns (Create)
app.post('/api/campaigns', async (req, res) => {
    const { date, address } = req.body;
    if (!date || !address) {
        return res.status(400).json({ message: 'Date and address are required.' });
    }
    try {
        const [result] = await pool.execute(
            'INSERT INTO Campaign (Camp_Date, Camp_Address) VALUES (?, ?)',
            [date, address]
        );
        res.status(201).json({ message: 'Campaign added successfully!', id: result.insertId });
    } catch (error) {
        console.error('Error adding campaign:', error);
        res.status(500).json({ message: 'Failed to add campaign.', error: error.message });
    }
});

// PUT /api/campaigns/:id (Update)
app.put('/api/campaigns/:id', async (req, res) => {
    const { date, address } = req.body;
    const { id } = req.params;
    if (!date || !address) {
        return res.status(400).json({ message: 'Date and address are required.' });
    }
    try {
        const [result] = await pool.execute(
            'UPDATE Campaign SET Camp_Date = ?, Camp_Address = ? WHERE Camp_ID = ?',
            [date, address, id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Campaign not found' });
        }
        res.json({ message: 'Campaign updated successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error updating campaign', error: error.message });
    }
});

// DELETE /api/campaigns/:id (Delete)
app.delete('/api/campaigns/:id', async (req, res) => {
    try {
        const [result] = await pool.execute('DELETE FROM Campaign WHERE Camp_ID = ?', [req.params.id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Campaign not found' });
        }
        res.json({ message: 'Campaign deleted successfully' });
    } catch (error) {
        // Handle foreign key constraint
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(400).json({ message: 'Cannot delete campaign. First, remove all volunteers assigned to it.' });
        }
        res.status(500).json({ message: 'Error deleting campaign', error: error.message });
    }
});

// ---------------------------------------------
// --- CAMPAIGN ASSIGNMENT API ENDPOINTS ---
// (For the Vol_ID, Camp_ID table)
// ---------------------------------------------

// Let's assume your linking table is named 'Volunteer_Campaign'
// ** If it's not, change 'Volunteer_Campaign' in all routes below to the correct name **

// GET /api/assignments (Read all)
app.get('/api/assignments', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM volunteer_campaign ORDER BY Camp_ID');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching assignments', error: error.message });
    }
});

// POST /api/assignments (Create)
app.post('/api/assignments', async (req, res) => {
    const { vol_id, camp_id } = req.body;
    try {
        await pool.execute(
            'INSERT INTO volunteer_campaign (Vol_ID, Camp_ID) VALUES (?, ?)',
            [vol_id, camp_id]
        );
        res.status(201).json({ message: 'Volunteer assigned successfully!' });
    } catch (error) {
        // Handle duplicate key
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'This volunteer is already assigned to this campaign.' });
        }
        // Handle foreign key violations
        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
             return res.status(404).json({ message: 'Invalid Volunteer ID or Campaign ID.' });
        }
        console.error('Error assigning volunteer:', error);
        res.status(500).json({ message: 'Failed to assign volunteer.', error: error.message });
    }
});

// DELETE /api/assignments/:vol_id/:camp_id (Delete)
app.delete('/api/assignments/:vol_id/:camp_id', async (req, res) => {
    const { vol_id, camp_id } = req.params;
    try {
        const [result] = await pool.execute(
            'DELETE FROM volunteer_campaign WHERE Vol_ID = ? AND Camp_ID = ?',
            [vol_id, camp_id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Assignment not found' });
        }
        res.json({ message: 'Assignment removed successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error removing assignment', error: error.message });
    }
});
// --- START THE SERVER ---
// ... (your existing startServer function) ...

// --- START THE SERVER ---
// We wrap this in an async function to test the DB connection first
async function startServer() {
    try {
        // Test the database connection
        const connection = await pool.getConnection();
        console.log('✅ Database connected successfully!');
        connection.release(); // Release the connection back to the pool

        // If the database connection is successful, start the Express server
        app.listen(PORT, () => {
            console.log(` Server is running on http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error(' Database connection failed:', error);
        process.exit(1); // Exit the process if DB connection fails
    }
}
startServer();
