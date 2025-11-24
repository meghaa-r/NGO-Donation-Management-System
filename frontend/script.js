--
// This one block now handles ALL pages.
document.addEventListener("DOMContentLoaded", () => {
    
    // 1. Code for index.html
    const proceedBtn = document.getElementById("proceed-btn");
    if (proceedBtn) {
        proceedBtn.addEventListener("click", () => {
            window.location.href = "dashboard.html";
        });
    }

    // 2. Code for dashboard.html
    // This block finds the 'donor-name' input to know it's on the dashboard.
    const donorNameInput = document.getElementById("donor-name"); 
    if (donorNameInput) {
        loadTotalDonations(); 
        initTopDonorsChart(); 
    }

    // 3. Code for admin.html (Donors)
    const adminTable = document.getElementById('donors-table-body');
    if (adminTable) {
        fetchAndRenderDonations(); 
        document.getElementById('search-btn').addEventListener('click', searchDonations);
        document.getElementById('clear-search-btn').addEventListener('click', fetchAndRenderDonations);
        document.getElementById('close-modal-btn').addEventListener('click', hideUpdateForm);
        
        const updateForm = document.getElementById('update-form');
        if (updateForm && document.getElementById('update-donor-id')) { 
             updateForm.addEventListener('submit', handleUpdateSubmit);
        }
        document.getElementById('update-modal').addEventListener('click', (e) => {
            if (e.target.id === 'update-modal') hideUpdateForm();
        });
    }

    // 4. Code for volunteer.html
    const registerBtn = document.getElementById('register-volunteer-btn');
    if (registerBtn) {
        registerBtn.addEventListener('click', registerVolunteer);
    }

    // 5. Code for volunteer-admin.html
    const volunteerAdminTable = document.getElementById('volunteers-table-body');
    if (volunteerAdminTable) {
        fetchAndRenderVolunteers();
        document.getElementById('search-volunteer-btn').addEventListener('click', searchVolunteers);
        document.getElementById('clear-volunteer-search-btn').addEventListener('click', fetchAndRenderVolunteers);
        document.getElementById('close-modal-btn').addEventListener('click', hideUpdateForm);
        
        const updateForm = document.getElementById('update-form');
        // Check if this is the volunteer modal by looking for a volunteer-specific ID
         if (updateForm && document.getElementById('update-vol-id')) { 
            updateForm.addEventListener('submit', handleVolunteerUpdateSubmit);
        }
        document.getElementById('update-modal').addEventListener('click', (e) => {
            if (e.target.id === 'update-modal') hideUpdateForm();
        });
    }

    // 6. Code for recipient-admin.html
    const recipientAddBtn = document.getElementById('add-recipient-btn');
    if (recipientAddBtn) {
        fetchAndRenderRecipients();
        fetchAndRenderRecipientContacts();
        recipientAddBtn.addEventListener('click', addNewRecipient);
        document.getElementById('search-recipient-btn').addEventListener('click', searchRecipients);
        document.getElementById('clear-recipient-search-btn').addEventListener('click', fetchAndRenderRecipients);
        document.getElementById('assign-random-btn').addEventListener('click', assignRandomly);
        document.getElementById('search-contact-btn').addEventListener('click', searchRecipientContacts);
        document.getElementById('clear-contact-search-btn').addEventListener('click', fetchAndRenderRecipientContacts);
        document.getElementById('update-recipient-form').addEventListener('submit', handleRecipientUpdateSubmit);
        document.getElementById('close-modal-btn-recipient').addEventListener('click', hideRecipientUpdateForm);
        document.getElementById('update-modal-recipient').addEventListener('click', (e) => {
            if (e.target.id === 'update-modal-recipient') hideRecipientUpdateForm();
        });
        document.getElementById('update-recipient-contact-form').addEventListener('submit', handleRecipientContactUpdateSubmit);
        document.getElementById('close-modal-btn-contact').addEventListener('click', hideRecipientContactUpdateForm);
        document.getElementById('update-modal-contact').addEventListener('click', (e) => {
            if (e.target.id === 'update-modal-contact') hideRecipientContactUpdateForm();
        });
    }

    // 7. Code for campaign-admin.html
    const campaignAddBtn = document.getElementById('add-campaign-btn');
    if (campaignAddBtn) {
        fetchAndRenderCampaigns();
        fetchAndRenderAssignments();
        campaignAddBtn.addEventListener('click', addNewCampaign);
        document.getElementById('assign-volunteer-btn').addEventListener('click', assignVolunteerToCampaign);
        document.getElementById('update-campaign-form').addEventListener('submit', handleCampaignUpdateSubmit);
        document.getElementById('close-modal-btn-campaign').addEventListener('click', hideCampaignUpdateForm);
        document.getElementById('update-modal-campaign').addEventListener('click', (e) => {
            if (e.target.id === 'update-modal-campaign') hideCampaignUpdateForm();
        });
    }
});

// --- NEW FUNCTION TO LOAD TOTAL ---
async function loadTotalDonations() {
    const amountElement = document.getElementById('total-donations-amount');
    if (!amountElement) return;

    try {
        const response = await fetch('http://localhost:3001/api/donations/total');
        const data = await response.json();

        if (response.ok) {
            // Format the number with commas (e.g., 1,25,000)
            amountElement.textContent = `₹ ${data.total.toLocaleString('en-IN')}`;
        } else {
            amountElement.textContent = '₹ --';
        }
    } catch (error) {
        console.error('Error loading total:', error);
        amountElement.textContent = 'Error';
    }
}
// --- NEW FUNCTION TO INITIALIZE THE TOP DONORS CHART ---
async function initTopDonorsChart() {
    try {
        const response = await fetch('http://localhost:3001/api/donations/top-donors');
        const data = await response.json();

        if (!response.ok) throw new Error(data.message);

        // Process the data for Chart.js
        const labels = data.map(item => item.Don_name);
        const amounts = data.map(item => item.totalDonated);

        const ctx = document.getElementById('topDonorsChart');
        if (!ctx) return; // Exit if canvas not found

        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Total Donated (₹)',
                    data: amounts,
                    backgroundColor: [
                        '#4CAF50',
                        '#2196F3',
                        '#FFC107',
                        '#E91E63',
                        '#9C27B0'
                    ],
                    borderColor: [
                        '#388E3C',
                        '#1976D2',
                        '#FFA000',
                        '#C2185B',
                        '#7B1FA2'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false // Hide legend since it's a simple chart
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            // Format the y-axis labels as currency
                            callback: function(value,_index, _values) {
                                return '₹' + value.toLocaleString('en-IN');
                            }
                        }
                    }
                }
            }
        });

    } catch (error) {
        console.error('Error initializing top donors chart:', error);
    }
}



// --- DASHBOARD PAGE FUNCTIONS ---

async function makeDonation() {
  const amount = document.getElementById("donation-amount").value;
  const message = document.getElementById("thank-you");
  const name = document.getElementById("donor-name").value;
  const address = document.getElementById("donor-address").value;
  const paymentMethod = document.getElementById("payment-method").value;

  // Get the new field values
  const email = document.getElementById("donor-email").value;
  const phone = document.getElementById("donor-phone").value;

  // Updated validation to include new fields
  if (name.trim() !== "" && address.trim() !== "" && amount && amount > 0 && paymentMethod !== "" && email.trim() !== "" && phone.trim() !== "") {

    // Add new fields to the data object
    const donationData = { name, address, amount, paymentMethod, email, phone };
    const result = await saveDonationToDatabase(donationData); 

    message.textContent = result.message; 

    if (result.success) {
        message.style.color = "green";
        // Clear all fields on success
        document.getElementById("donation-amount").value = "";
        document.getElementById("donor-name").value = "";
        document.getElementById("donor-address").value = "";
        document.getElementById("payment-method").value = "";
        document.getElementById("donor-email").value = "";
        document.getElementById("donor-phone").value = "";
    } else {
        message.style.color = "red";
    }
  } 
  else if(name.trim()!="" && address.trim()!="" && amount<0){
    message.textContent = "Please enter valid amount";
    message.style.color = "red";
  }
  else {
    message.textContent = "Please fill all fields";
    message.style.color = "red";
  }
}

async function saveDonationToDatabase(donationData) {
    try {
        const response = await fetch('http://localhost:3001/api/donations', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(donationData),
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'An error occurred on the server.');
        }

        return { success: true, message: result.message };

    } catch (error) {
        console.error('Error saving donation:', error);
        return { success: false, message: error.message || "Could not connect to the server." };
    }
}


// --- ADMIN PANEL FUNCTIONS ---

// 1. Main function to fetch and render all donations
async function fetchAndRenderDonations() {
    const tableBody = document.getElementById('donors-table-body');
    if (!tableBody) return; 

    try {
        const response = await fetch('http://localhost:3001/api/donations');
        const donations = await response.json();

        if (response.ok) {
            renderTable(donations);
        } else {
            tableBody.innerHTML = `<tr><td colspan="6" style="color:red;">${donations.message || "Failed to fetch data."}</td></tr>`;
        }
    } catch (error) {
        console.error('Fetch Error:', error);
        tableBody.innerHTML = `<tr><td colspan="6" style="color:red;">Could not connect to server.</td></tr>`;
    }
}

// 2. Helper function to build the table HTML
function renderTable(donations) {
    const tableBody = document.getElementById('donors-table-body');
    if (!tableBody) return;

    if (donations.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6">No donations found.</td></tr>';
        return;
    }

    tableBody.innerHTML = donations.map(d => `
        <tr>
            <td>${d.donar_id}</td>
            <td>${d.Don_name}</td>
            <td>${d.Don_Address}</td>
            <td>₹${d.don_amount}</td>
            <td>${d['Mode of Donation']}</td>
            <td class="action-buttons">
                <button class="action-btn update-btn" onclick="showUpdateForm(${d.donar_id})">
                    <span class="material-icons">edit</span>
                </button>
                <button class="action-btn delete-btn" onclick="deleteDonation(${d.donar_id})">
                    <span class="material-icons">delete</span>
                </button>
            </td>
        </tr>
    `).join('');
}

// 3. Function to handle Search
async function searchDonations() {
    const searchTerm = document.getElementById('search-input').value;
    if (!searchTerm) {
        fetchAndRenderDonations();
        return;
    }
    
    try {
        const response = await fetch(`http://localhost:3001/api/donations/search/${searchTerm}`);
        const donations = await response.json();
        if (response.ok) {
            renderTable(donations);
        } else {
            setMessage(donations.message || 'Search failed.', 'red');
        }
    } catch (error) {
        console.error('Search Error:', error);
        setMessage('Could not connect to server for search.', 'red');
    }
}

// 4. Function to DELETE a donation
async function deleteDonation(id) {
    if (!confirm('Are you sure you want to delete this donation?')) {
        return;
    }

    try {
        const response = await fetch(`http://localhost:3001/api/donations/${id}`, {
            method: 'DELETE',
        });
        
        const result = await response.json();
        
        if (response.ok) {
            setMessage(result.message, 'green');
            fetchAndRenderDonations(); // Refresh the table
        } else {
            setMessage(result.message, 'red');
        }
    } catch (error) {
        console.error('Delete Error:', error);
        setMessage('Could not connect to server to delete.', 'red');
    }
}

// 5. Function to show the Update Form
async function showUpdateForm(id) {
    try {
        const response = await fetch(`http://localhost:3001/api/donations/${id}`);
        const donation = await response.json();

        if (!response.ok) {
            setMessage(donation.message, 'red');
            return;
        }

        document.getElementById('update-donor-id').value = donation.donar_id;
        document.getElementById('update-donor-name').value = donation.Don_name;
        document.getElementById('update-donor-address').value = donation.Don_Address;
        document.getElementById('update-donation-amount').value = donation.don_amount;
        document.getElementById('update-payment-method').value = donation['Mode of Donation'];
        document.getElementById('update-modal').style.display = 'flex';

    } catch (error) {
        console.error('Error fetching donation for update:', error);
        setMessage('Could not fetch donation data.', 'red');
    }
}

// 6. Function to HIDE the Update Form
function hideUpdateForm() {
    document.getElementById('update-modal').style.display = 'none';
}

// 7. Function to handle the Update Form submission
async function handleUpdateSubmit(event) {
    event.preventDefault(); 
    
    const id = document.getElementById('update-donor-id').value;
    const donationData = {
        name: document.getElementById('update-donor-name').value,
        address: document.getElementById('update-donor-address').value,
        amount: document.getElementById('update-donation-amount').value,
        paymentMethod: document.getElementById('update-payment-method').value
    };

    try {
        const response = await fetch(`http://localhost:3001/api/donations/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(donationData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            setMessage(result.message, 'green');
            hideUpdateForm();
            fetchAndRenderDonations(); // Refresh the table
        } else {
            setMessage(result.message, 'red');
        }
    } catch (error) {
        console.error('Update Error:', error);
        setMessage('Could not connect to server to update.', 'red');
    }
}

// Helper to show messages on the admin page
function setMessage(message, color) {
    const messageElement = document.getElementById('admin-message');
    if (messageElement) {
        messageElement.textContent = message;
        messageElement.style.color = color;
    }
}
//_File: script.js_

// ... (all your existing donor functions) ...

// ------------------------------------
// --- VOLUNTEER REGISTRATION FUNCTIONS ---
// ------------------------------------

async function registerVolunteer() {
    const message = document.getElementById("register-message");
    
    // Get all form data
    const fName = document.getElementById("vol-fname").value;
    const mName = document.getElementById("vol-mname").value;
    const lName = document.getElementById("vol-lname").value;
    const dob = document.getElementById("vol-dob").value;
    const age = document.getElementById("vol-age").value;
    const email = document.getElementById("vol-email").value;
    const phone = document.getElementById("vol-phone").value;

    // Validate
    if (!fName || !lName || !dob || !age || !email || !phone) {
        message.textContent = "Please fill all required fields.";
        message.style.color = "red";
        return;
    }

    const volunteerData = { fName, mName, lName, dob, age, email, phone };
    const result = await saveVolunteerToDatabase(volunteerData);

    message.textContent = result.message;
    if (result.success) {
        message.style.color = "green";
        // Clear form
        document.getElementById("vol-fname").value = "";
        document.getElementById("vol-mname").value = "";
        document.getElementById("vol-lname").value = "";
        document.getElementById("vol-dob").value = "";
        document.getElementById("vol-age").value = "";
        document.getElementById("vol-email").value = "";
        document.getElementById("vol-phone").value = "";
    } else {
        message.style.color = "red";
    }
}

async function saveVolunteerToDatabase(volunteerData) {
    try {
        const response = await fetch('http://localhost:3001/api/volunteers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(volunteerData),
        });
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.message || 'An error occurred.');
        }
        return { success: true, message: result.message };
    } catch (error) {
        console.error('Error saving volunteer:', error);
        return { success: false, message: error.message || "Could not connect to server." };
    }
}


// ------------------------------------
// --- VOLUNTEER ADMIN PANEL FUNCTIONS ---
// ------------------------------------

async function fetchAndRenderVolunteers() {
    const tableBody = document.getElementById('volunteers-table-body');
    if (!tableBody) return;

    try {
        const response = await fetch('http://localhost:3001/api/volunteers');
        const volunteers = await response.json();
        if (response.ok) {
            renderVolunteerTable(volunteers);
        } else {
            tableBody.innerHTML = `<tr><td colspan="7" style="color:red;">${volunteers.message || "Failed to fetch data."}</td></tr>`;
        }
    } catch (error) {
        console.error('Fetch Error:', error);
        tableBody.innerHTML = `<tr><td colspan="7" style="color:red;">Could not connect to server.</td></tr>`;
    }
}

function renderVolunteerTable(volunteers) {
    const tableBody = document.getElementById('volunteers-table-body');
    if (volunteers.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="7">No volunteers found.</td></tr>';
        return;
    }

    tableBody.innerHTML = volunteers.map(v => {
        // Handle optional middle name
        const fullName = [v.F_Name, v.M_Name, v.L_Name].filter(Boolean).join(' ');
        // Format date as YYYY-MM-DD
        const dob_formatted = v.DOB ? v.DOB.split('T')[0] : 'N/A';
        
        return `
        <tr>
            <td>${v.vol_id}</td>
            <td>${fullName}</td>
            <td>${dob_formatted}</td>
            <td>${v.Age}</td>
            <td>${v.Vol_contact_no || 'N/A'}</td>
            <td>${v.Vol_email_id || 'N/A'}</td>
            <td class="action-buttons">
                <button class="action-btn update-btn" onclick="showVolunteerUpdateForm(${v.vol_id})">
                    <span class="material-icons">edit</span>
                </button>
                <button class="action-btn delete-btn" onclick="deleteVolunteer(${v.vol_id})">
                    <span class="material-icons">delete</span>
                </button>
            </td>
        </tr>
    `}).join('');
}

async function searchVolunteers() {
    const searchTerm = document.getElementById('search-volunteer-input').value;
    if (!searchTerm) {
        fetchAndRenderVolunteers();
        return;
    }
    try {
        const response = await fetch(`http://localhost:3001/api/volunteers/search/${searchTerm}`);
        const volunteers = await response.json();
        if (response.ok) {
            renderVolunteerTable(volunteers);
        } else {
            setMessage(volunteers.message || 'Search failed.', 'red');
        }
    } catch (error) {
        console.error('Search Error:', error);
        setMessage('Could not connect to server for search.', 'red');
    }
}

async function deleteVolunteer(id) {
    if (!confirm('Are you sure you want to delete this volunteer?')) return;
    try {
        const response = await fetch(`http://localhost:3001/api/volunteers/${id}`, {
            method: 'DELETE',
        });
        const result = await response.json();
        if (response.ok) {
            setMessage(result.message, 'green');
            fetchAndRenderVolunteers();
        } else {
            setMessage(result.message, 'red');
        }
    } catch (error) {
        console.error('Delete Error:', error);
        setMessage('Could not connect to server to delete.', 'red');
    }
}

async function showVolunteerUpdateForm(id) {
    try {
        const response = await fetch(`http://localhost:3001/api/volunteers/${id}`);
        const v = await response.json();
        if (!response.ok) {
            setMessage(v.message, 'red');
            return;
        }

        document.getElementById('update-vol-id').value = v.vol_id;
        document.getElementById('update-vol-fname').value = v.F_Name;
        document.getElementById('update-vol-mname').value = v.M_Name;
        document.getElementById('update-vol-lname').value = v.L_Name;
        document.getElementById('update-vol-dob').value = v.DOB.split('T')[0];
        document.getElementById('update-vol-age').value = v.Age;
        document.getElementById('update-vol-email').value = v.Vol_email_id;
        document.getElementById('update-vol-phone').value = v.Vol_contact_no;

        document.getElementById('update-modal').style.display = 'flex';
    } catch (error) {
        console.error('Error fetching volunteer for update:', error);
        setMessage('Could not fetch volunteer data.', 'red');
    }
}

async function handleVolunteerUpdateSubmit(event) {
    event.preventDefault();
    const id = document.getElementById('update-vol-id').value;
    
    const volunteerData = {
        fName: document.getElementById('update-vol-fname').value,
        mName: document.getElementById('update-vol-mname').value,
        lName: document.getElementById('update-vol-lname').value,
        dob: document.getElementById('update-vol-dob').value,
        age: document.getElementById('update-vol-age').value,
        email: document.getElementById('update-vol-email').value,
        phone: document.getElementById('update-vol-phone').value
    };

    try {
        const response = await fetch(`http://localhost:3001/api/volunteers/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(volunteerData)
        });
        const result = await response.json();
        if (response.ok) {
            setMessage(result.message, 'green');
            hideUpdateForm();
            fetchAndRenderVolunteers();
        } else {
            setMessage(result.message, 'red');
        }
    } catch (error) {
        console.error('Update Error:', error);
        setMessage('Could not connect to server to update.', 'red');
    }
}

// --- UPDATE YOUR DOMContentLoaded ---
// Find your existing 'DOMContentLoaded' listener and ADD these new parts
document.addEventListener("DOMContentLoaded", () => {
  // ... (keep all existing code for proceedBtn, donateBtn, and adminTable) ...
  
  // --- ADD THIS CODE ---
  // 4. Code for volunteer.html
  const registerBtn = document.getElementById('register-volunteer-btn');
  if (registerBtn) {
      registerBtn.addEventListener('click', registerVolunteer);
  }

  // 5. Code for volunteer-admin.html
  const volunteerAdminTable = document.getElementById('volunteers-table-body');
  if (volunteerAdminTable) {
      fetchAndRenderVolunteers();

      // Add listeners for Search
      document.getElementById('search-volunteer-btn').addEventListener('click', searchVolunteers);
      document.getElementById('clear-volunteer-search-btn').addEventListener('click', fetchAndRenderVolunteers);

      // Add listeners for Update Modal
      // Note: We re-use the *same* modal element from admin.html
      // If you are on volunteer-admin, we must attach the *volunteer* submit handler
      const updateForm = document.getElementById('update-form');
      if (updateForm) {
          // Remove donor listener just in case, and add volunteer one
          updateForm.removeEventListener('submit', handleUpdateSubmit);
      
          // Check if we are on the volunteer admin page by checking the update form's content
          if(document.getElementById('update-vol-id')) {
            updateForm.addEventListener('submit', handleVolunteerUpdateSubmit);
          }
      }
      
      const closeModalBtn = document.getElementById('close-modal-btn');
      if (closeModalBtn) {
        closeModalBtn.addEventListener('click', hideUpdateForm);
      }

      const updateModal = document.getElementById('update-modal');
      if (updateModal) {
        updateModal.addEventListener('click', (e) => {
            if (e.target.id === 'update-modal') {
                hideUpdateForm();
            }
        });
      }
  }
});
//_File: script.js_

// --- NEW HELPER FUNCTION TO CALCULATE AGE ---
// ------------------------------------
// --- NEW: RECIPIENT ADMIN FUNCTIONS ---
// ------------------------------------

// 1. ADD NEW RECIPIENT (with contact)


// --- HELPER FUNCTIONS ---

// Updated helper to target different message elements
function setMessage(message, color, elementId) {
    const messageElement = document.getElementById(elementId);
    if (messageElement) {
        messageElement.textContent = message;
        messageElement.style.color = color;
    }
}
// ------------------------------------
// --- NEW: RECIPIENT ADMIN FUNCTIONS ---
// ------------------------------------

// 1. ADD NEW RECIPIENT (with contact)
async function addNewRecipient() {
    const message = document.getElementById("add-recipient-message");
    const name = document.getElementById("add-rec-name").value;
    const address = document.getElementById("add-rec-address").value;
    const phone = document.getElementById("add-rec-phone").value;
    const email = document.getElementById("add-rec-email").value;

    if (!name || !address || !phone || !email) {
        message.textContent = "Please fill all fields.";
        message.style.color = "red";
        return;
    }

    try {
        // This new endpoint must be created on your backend
        const response = await fetch('http://localhost:3001/api/recipients/with-contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, address, phone, email })
        });

        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.message || 'An error occurred.');
        }

        message.textContent = result.message;
        message.style.color = "green";
        // Clear form
        document.getElementById("add-rec-name").value = "";
        document.getElementById("add-rec-address").value = "";
        document.getElementById("add-rec-phone").value = "";
        document.getElementById("add-rec-email").value = "";
        
        // Refresh both tables
        fetchAndRenderRecipients();
        fetchAndRenderRecipientContacts();

    } catch (error) {
        console.error('Error adding recipient:', error);
        message.textContent = error.message || "Could not connect to server.";
        message.style.color = "red";
    }
}

// 2. FETCH/RENDER RECIPIENTS (Table 1)
async function fetchAndRenderRecipients() {
    const tableBody = document.getElementById('recipients-table-body');
    if (!tableBody) return;

    try {
        const response = await fetch('http://localhost:3001/api/recipients');
        const recipients = await response.json();
        if (response.ok) {
            renderRecipientTable(recipients);
        } else {
            tableBody.innerHTML = `<tr><td colspan="5" style="color:red;">${recipients.message || "Failed to fetch data."}</td></tr>`;
        }
    } catch (error) {
        console.error('Fetch Error:', error);
        tableBody.innerHTML = `<tr><td colspan="5" style="color:red;">Could not connect to server.</td></tr>`;
    }
}

function renderRecipientTable(recipients) {
    const tableBody = document.getElementById('recipients-table-body');
    if (recipients.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="5">No recipients found.</td></tr>';
        return;
    }
    tableBody.innerHTML = recipients.map(r => `
        <tr>
            <td>${r.Rec_ID}</td>
            <td>${r.Rec_Name}</td>
            <td>${r.Rec_Address}</td>
            <td>${r.vol_id || 'Not Assigned'}</td>
            <td class="action-buttons">
                <button class="action-btn update-btn" onclick="showRecipientUpdateForm(${r.Rec_ID})">
                    <span class="material-icons">edit</span>
                </button>
                <button class="action-btn delete-btn" onclick="deleteRecipient(${r.Rec_ID})">
                    <span class="material-icons">delete</span>
                </button>
            </td>
        </tr>
    `).join('');
}

// 3. SEARCH RECIPIENTS
async function searchRecipients() {
    const searchTerm = document.getElementById('search-recipient-input').value;
    if (!searchTerm) {
        fetchAndRenderRecipients();
        return;
    }
    try {
        const response = await fetch(`http://localhost:3001/api/recipients/search/${searchTerm}`);
        const recipients = await response.json();
        if (response.ok) {
            renderRecipientTable(recipients);
        } else {
            setMessage(recipients.message || 'Search failed.', 'red', 'admin-message');
        }
    } catch (error) {
        console.error('Search Error:', error);
        setMessage('Could not connect to server for search.', 'red', 'admin-message');
    }
}

// 4. DELETE RECIPIENT
async function deleteRecipient(id) {
    if (!confirm('Are you sure you want to delete this recipient? This may also delete their contacts.')) return;
    try {
        const response = await fetch(`http://localhost:3001/api/recipients/${id}`, {
            method: 'DELETE',
        });
        const result = await response.json();
        if (response.ok) {
            setMessage(result.message, 'green', 'admin-message');
            fetchAndRenderRecipients();
            fetchAndRenderRecipientContacts(); // Refresh contacts table too
        } else {
            setMessage(result.message, 'red', 'admin-message');
        }
    } catch (error) {
        console.error('Delete Error:', error);
        setMessage('Could not connect to server to delete.', 'red', 'admin-message');
    }
}

// 5. UPDATE RECIPIENT (MODAL 1)
async function showRecipientUpdateForm(id) {
    try {
        const response = await fetch(`http://localhost:3001/api/recipients/${id}`);
        const r = await response.json();
        if (!response.ok) {
            setMessage(r.message, 'red', 'admin-message');
            return;
        }
        document.getElementById('update-rec-id').value = r.Rec_ID;
        document.getElementById('update-rec-name').value = r.Rec_Name;
        document.getElementById('update-rec-address').value = r.Rec_Address;
        document.getElementById('update-rec-vol-id').value = r.vol_id;
        document.getElementById('update-modal-recipient').style.display = 'flex';
    } catch (error) {
        console.error('Error fetching recipient for update:', error);
        setMessage('Could not fetch recipient data.', 'red', 'admin-message');
    }
}

function hideRecipientUpdateForm() {
    document.getElementById('update-modal-recipient').style.display = 'none';
}

async function handleRecipientUpdateSubmit(event) {
    event.preventDefault();
    const id = document.getElementById('update-rec-id').value;
    const recipientData = {
        name: document.getElementById('update-rec-name').value,
        address: document.getElementById('update-rec-address').value,
        vol_id: document.getElementById('update-rec-vol-id').value || null 
    };
    try {
        const response = await fetch(`http://localhost:3001/api/recipients/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(recipientData)
        });
        const result = await response.json();
        if (response.ok) {
            setMessage(result.message, 'green', 'admin-message');
            hideRecipientUpdateForm();
            fetchAndRenderRecipients();
        } else {
            setMessage(result.message, 'red', 'admin-message');
        }
    } catch (error)
    {
        console.error('Update Error:', error);
        setMessage('Could not connect to server to update.', 'red', 'admin-message');
    }
}

// 6. ASSIGN RANDOMLY
async function assignRandomly() {
    if (!confirm('This will randomly assign a volunteer to ALL recipients. Are you sure?')) {
        return;
    }
    try {
        const response = await fetch('http://localhost:3001/api/assign-random', {
            method: 'POST'
        });
        const result = await response.json();
        if (response.ok) {
            setMessage(result.message, 'green', 'admin-message');
            fetchAndRenderRecipients(); // Refresh table
        } else {
            setMessage(result.message, 'red', 'admin-message');
        }
    } catch (error) {
        console.error('Random Assign Error:', error);
        setMessage('Could not connect to server to assign.', 'red', 'admin-message');
    }
}

// 7. FETCH/RENDER RECIPIENT CONTACTS (Table 2)
async function fetchAndRenderRecipientContacts() {
    const tableBody = document.getElementById('recipient-contacts-table-body');
    if (!tableBody) return;
    try {
        const response = await fetch('http://localhost:3001/api/recipient-contacts');
        const contacts = await response.json();
        if (response.ok) {
            renderRecipientContactTable(contacts);
        } else {
            tableBody.innerHTML = `<tr><td colspan="5" style="color:red;">${contacts.message || "Failed to fetch data."}</td></tr>`;
        }
    } catch (error) {
        console.error('Fetch Error:', error);
        tableBody.innerHTML = `<tr><td colspan="5" style="color:red;">Could not connect to server.</td></tr>`;
    }
}

function renderRecipientContactTable(contacts) {
    const tableBody = document.getElementById('recipient-contacts-table-body');
    if (contacts.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="5">No recipient contacts found.</td></tr>';
        return;
    }
    tableBody.innerHTML = contacts.map(c => `
        <tr>
            <td>${c.Rec_ID}</td>
            <td>${c.Rec_contact_ID}</td>
            <td>${c.Rec_contact_no}</td>
            <td>${c.Rec_email_id}</td>
            <td class="action-buttons">
                <button class="action-btn update-btn" onclick="showRecipientContactUpdateForm(${c.Rec_ID}, ${c.Rec_contact_ID})">
                    <span class="material-icons">edit</span>
                </button>
                <button class="action-btn delete-btn" onclick="deleteRecipientContact(${c.Rec_ID}, ${c.Rec_contact_ID})">
                    <span class="material-icons">delete</span>
                </button>
            </td>
        </tr>
    `).join('');
}

// 8. SEARCH RECIPIENT CONTACTS
async function searchRecipientContacts() {
    const searchTerm = document.getElementById('search-contact-input').value;
    if (!searchTerm) {
        fetchAndRenderRecipientContacts();
        return;
    }
    try {
        const response = await fetch(`http://localhost:3001/api/recipient-contacts/search/${searchTerm}`);
        const contacts = await response.json();
        if (response.ok) {
            renderRecipientContactTable(contacts);
        } else {
            setMessage(contacts.message || 'Search failed.', 'red', 'admin-message-contact');
        }
    } catch (error) {
        console.error('Search Error:', error);
        setMessage('Could not connect to server for search.', 'red', 'admin-message-contact');
    }
}

// 9. DELETE RECIPIENT CONTACT
async function deleteRecipientContact(rec_id, contact_id) {
    if (!confirm('Are you sure you want to delete this contact?')) return;
    try {
        const response = await fetch(`http://localhost:3001/api/recipient-contacts/${rec_id}/${contact_id}`, {
            method: 'DELETE',
        });
        const result = await response.json();
        if (response.ok) {
            setMessage(result.message, 'green', 'admin-message-contact');
            fetchAndRenderRecipientContacts();
        } else {
            setMessage(result.message, 'red', 'admin-message-contact');
        }
    } catch (error) {
        console.error('Delete Error:', error);
        setMessage('Could not connect to server to delete.', 'red', 'admin-message-contact');
    }
}

// 10. UPDATE RECIPIENT CONTACT (MODAL 2)
async function showRecipientContactUpdateForm(rec_id, contact_id) {
    try {
        const response = await fetch(`http://localhost:3001/api/recipient-contacts/${rec_id}/${contact_id}`);
        const c = await response.json();
        if (!response.ok) {
            setMessage(c.message, 'red', 'admin-message-contact');
            return;
        }
        document.getElementById('update-rec-contact-rec-id').value = c.Rec_ID;
        document.getElementById('update-rec-contact-id').value = c.Rec_contact_ID;
        document.getElementById('update-rec-contact-no').value = c.Rec_contact_no;
        document.getElementById('update-rec-contact-email').value = c.Rec_email_id;
        document.getElementById('update-modal-contact').style.display = 'flex';
    } catch (error) {
        console.error('Error fetching contact for update:', error);
        setMessage('Could not fetch contact data.', 'red', 'admin-message-contact');
    }
}

function hideRecipientContactUpdateForm() {
    document.getElementById('update-modal-contact').style.display = 'none';
}

async function handleRecipientContactUpdateSubmit(event) {
    event.preventDefault();
    const rec_id = document.getElementById('update-rec-contact-rec-id').value;
    const contact_id = document.getElementById('update-rec-contact-id').value;
    const contactData = {
        contact_no: document.getElementById('update-rec-contact-no').value,
        email: document.getElementById('update-rec-contact-email').value
    };
    try {
        const response = await fetch(`http://localhost:3001/api/recipient-contacts/${rec_id}/${contact_id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(contactData)
        });
        const result = await response.json();
        if (response.ok) {
            setMessage(result.message, 'green', 'admin-message-contact');
            hideRecipientContactUpdateForm();
            fetchAndRenderRecipientContacts();
        } else {
            setMessage(result.message, 'red', 'admin-message-contact');
        }
    } catch (error) {
        console.error('Update Error:', error);
        setMessage('Could not connect to server to update.', 'red', 'admin-message-contact');
    }
}
// ------------------------------------
// --- NEW: CAMPAIGN ADMIN FUNCTIONS ---
// ------------------------------------

// 1. ADD NEW CAMPAIGN
async function addNewCampaign() {
    const message = document.getElementById("add-campaign-message");
    const date = document.getElementById("add-camp-date").value;
    const address = document.getElementById("add-camp-address").value;

    if (!date || !address) {
        message.textContent = "Please fill all fields.";
        message.style.color = "red";
        return;
    }

    try {
        const response = await fetch('http://localhost:3001/api/campaigns', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ date, address })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'An error occurred.');

        message.textContent = result.message;
        message.style.color = "green";
        document.getElementById("add-camp-date").value = "";
        document.getElementById("add-camp-address").value = "";
        
        fetchAndRenderCampaigns(); // Refresh the campaign table
    } catch (error) {
        console.error('Error adding campaign:', error);
        message.textContent = error.message || "Could not connect to server.";
        message.style.color = "red";
    }
}

// 2. FETCH/RENDER CAMPAIGNS (Table 1)
async function fetchAndRenderCampaigns() {
    const tableBody = document.getElementById('campaigns-table-body');
    if (!tableBody) return;
    try {
        const response = await fetch('http://localhost:3001/api/campaigns');
        const campaigns = await response.json();
        if (!response.ok) throw new Error(campaigns.message);
        
        if (campaigns.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="4">No campaigns found.</td></tr>';
            return;
        }
        tableBody.innerHTML = campaigns.map(c => {
            const campDate = c.Camp_Date ? c.Camp_Date.split('T')[0] : 'N/A';
            return `
            <tr>
                <td>${c.Camp_ID}</td>
                <td>${campDate}</td>
                <td>${c.Camp_Address}</td>
                <td class="action-buttons">
                    <button class="action-btn update-btn" onclick="showCampaignUpdateForm(${c.Camp_ID})">
                        <span class="material-icons">edit</span>
                    </button>
                    <button class="action-btn delete-btn" onclick="deleteCampaign(${c.Camp_ID})">
                        <span class="material-icons">delete</span>
                    </button>
                </td>
            </tr>
        `}).join('');
    } catch (error) {
        console.error('Fetch Error:', error);
        tableBody.innerHTML = `<tr><td colspan="4" style="color:red;">${error.message}</td></tr>`;
    }
}

// 3. DELETE CAMPAIGN
async function deleteCampaign(id) {
    if (!confirm('Are you sure? Deleting a campaign may also delete assignments.')) return;
    try {
        const response = await fetch(`http://localhost:3001/api/campaigns/${id}`, { method: 'DELETE' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message);
        
        setMessage(result.message, 'green', 'campaign-message');
        fetchAndRenderCampaigns();
        fetchAndRenderAssignments(); // Assignments might be deleted (CASCADE)
    } catch (error) {
        console.error('Delete Error:', error);
        setMessage(error.message, 'red', 'campaign-message');
    }
}

// 4. UPDATE CAMPAIGN (MODAL)
async function showCampaignUpdateForm(id) {
    try {
        const response = await fetch(`http://localhost:3001/api/campaigns/${id}`);
        const c = await response.json();
        if (!response.ok) throw new Error(c.message);

        document.getElementById('update-camp-id').value = c.Camp_ID;
        document.getElementById('update-camp-date').value = c.Camp_Date.split('T')[0];
        document.getElementById('update-camp-address').value = c.Camp_Address;
        document.getElementById('update-modal-campaign').style.display = 'flex';
    } catch (error) {
        console.error('Error fetching campaign:', error);
        setMessage(error.message, 'red', 'campaign-message');
    }
}

function hideCampaignUpdateForm() {
    document.getElementById('update-modal-campaign').style.display = 'none';
}

async function handleCampaignUpdateSubmit(event) {
    event.preventDefault();
    const id = document.getElementById('update-camp-id').value;
    const campaignData = {
        date: document.getElementById('update-camp-date').value,
        address: document.getElementById('update-camp-address').value,
    };
    try {
        const response = await fetch(`http://localhost:3001/api/campaigns/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(campaignData)
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message);
        
        setMessage(result.message, 'green', 'campaign-message');
        hideCampaignUpdateForm();
        fetchAndRenderCampaigns();
    } catch (error) {
        console.error('Update Error:', error);
        setMessage(error.message, 'red', 'campaign-message');
    }
}

// 5. ASSIGN VOLUNTEER TO CAMPAIGN (Table 2)
async function assignVolunteerToCampaign() {
    const message = document.getElementById("assign-message");
    const vol_id = document.getElementById("assign-vol-id").value;
    const camp_id = document.getElementById("assign-camp-id").value;

    if (!vol_id || !camp_id) {
        message.textContent = "Please enter both IDs.";
        message.style.color = "red";
        return;
    }

    try {
        const response = await fetch('http://localhost:3001/api/assignments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ vol_id, camp_id })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'An error occurred.');

        message.textContent = result.message;
        message.style.color = "green";
        document.getElementById("assign-vol-id").value = "";
        document.getElementById("assign-camp-id").value = "";
        
        fetchAndRenderAssignments(); // Refresh the assignments table
    } catch (error) {
        console.error('Error assigning volunteer:', error);
        message.textContent = error.message || "Could not connect to server.";
        message.style.color = "red";
    }
}

// 6. FETCH/RENDER ASSIGNMENTS (Table 2)
async function fetchAndRenderAssignments() {
    const tableBody = document.getElementById('assignments-table-body');
    if (!tableBody) return;
    try {
        const response = await fetch('http://localhost:3001/api/assignments');
        const assignments = await response.json();
        if (!response.ok) throw new Error(assignments.message);
        
        if (assignments.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="3">No volunteers assigned to campaigns.</td></tr>';
            return;
        }
        tableBody.innerHTML = assignments.map(a => `
            <tr>
                <td>${a.Vol_ID}</td>
                <td>${a.Camp_ID}</td>
                <td class="action-buttons">
                    <button class="action-btn delete-btn" onclick="deleteAssignment(${a.Vol_ID}, ${a.Camp_ID})">
                        <span class="material-icons">delete</span>
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Fetch Error:', error);
        tableBody.innerHTML = `<tr><td colspan="3" style="color:red;">${error.message}</td></tr>`;
    }
}

// 7. DELETE ASSIGNMENT
async function deleteAssignment(vol_id, camp_id) {
    if (!confirm('Remove this volunteer from this campaign?')) return;
    try {
        const response = await fetch(`http://localhost:3001/api/assignments/${vol_id}/${camp_id}`, { method: 'DELETE' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message);
        
        setMessage(result.message, 'green', 'assignment-message');
        fetchAndRenderAssignments();
    } catch (error) {
        console.error('Delete Error:', error);
        setMessage(error.message, 'red', 'assignment-message');
    }
}
// Helper to calculate age (from your provided file)
function calculateAge(dobString) {
    if (!dobString) return null;
    const dob = new Date(dobString);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
        age--;
    }
    return age;
}
