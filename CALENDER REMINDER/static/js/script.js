document.addEventListener('DOMContentLoaded', () => {
    const calendarGrid = document.querySelector('.calendar-grid');
    const selectedDateDisplay = document.getElementById('selected-date-display');
    const reminderList = document.getElementById('reminder-list');
    const addReminderForm = document.getElementById('add-reminder-form');
    const reminderInput = document.getElementById('reminder-input');
    const addReminderBtn = document.getElementById('add-reminder-btn');

    let selectedDate = null;

    calendarGrid.addEventListener('click', (event) => {
        const dayCell = event.target.closest('.day-cell');
        if (dayCell && !dayCell.classList.contains('empty')) {
            // Remove 'selected' from previously selected cell
            const currentSelected = document.querySelector('.day-cell.selected');
            if (currentSelected) {
                currentSelected.classList.remove('selected');
            }

            // Add 'selected' to the new cell
            dayCell.classList.add('selected');

            selectedDate = dayCell.dataset.date;
            selectedDateDisplay.textContent = new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', {
                year: 'numeric', month: 'long', day: 'numeric'
            });
            
            fetchReminders(selectedDate);
            addReminderForm.classList.remove('hidden');
        }
    });

    addReminderBtn.addEventListener('click', () => {
        const text = reminderInput.value.trim();
        if (text && selectedDate) {
            addReminder(selectedDate, text);
        }
    });

    reminderList.addEventListener('click', (event) => {
        if (event.target.classList.contains('delete-btn')) {
            const text = event.target.dataset.text;
            if (confirm(`Are you sure you want to delete this reminder: "${text}"?`)) {
                deleteReminder(selectedDate, text);
            }
        }
    });

    async function fetchReminders(date) {
        const response = await fetch(`/api/reminders?date=${date}`);
        const reminders = await response.json();
        renderReminders(reminders);
    }

    function renderReminders(reminders) {
        reminderList.innerHTML = '';
        if (reminders.length === 0) {
            reminderList.innerHTML = '<p>No reminders for this day.</p>';
            return;
        }
        reminders.forEach(text => {
            const item = document.createElement('div');
            item.className = 'reminder-item';
            item.innerHTML = `
                <span>${escapeHTML(text)}</span>
                <button class="delete-btn" data-text="${escapeHTML(text)}">&times;</button>
            `;
            reminderList.appendChild(item);
        });
    }

    async function addReminder(date, text) {
        const response = await fetch('/api/reminders/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ date, text })
        });
        if (response.ok) {
            reminderInput.value = '';
            fetchReminders(date);
            // Mark the day as having a reminder without a full page reload
            document.querySelector(`[data-date="${date}"]`).classList.add('has-reminder');
        }
    }

    async function deleteReminder(date, text) {
        const response = await fetch('/api/reminders/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ date, text })
        });
        if (response.ok) {
            fetchReminders(date);
            // Logic to check if we should remove the 'has-reminder' class
            // A simple way is to refetch and see if reminders are now empty
            const remaining = await (await fetch(`/api/reminders?date=${date}`)).json();
            if (remaining.length === 0) {
                 document.querySelector(`[data-date="${date}"]`).classList.remove('has-reminder');
            }
        }
    }
    
    // Simple function to prevent HTML injection
    function escapeHTML(str) {
        return str.replace(/[&<>"']/g, function(match) {
            return {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            }[match];
        });
    }

});