import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getDatabase, ref, set, onValue } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

// --- 1. ATTACH FUNCTIONS IMMEDIATELY SO BUTTONS NEVER BREAK ---
window.toggleTheme = toggleTheme;
window.addNewPlayer = addNewPlayer;
window.submitRound = submitRound;
window.copySummary = copySummary;
window.showPlayerDetails = showPlayerDetails;
window.closeModal = closeModal;
window.removePlayer = removePlayer;
window.resetGame = resetGame;
window.joinRoom = joinRoom;

// --- 2. GAME STATE ---
let players = ['deepak', 'marc', 'aarush'];
let balances = { deepak: 0, marc: 0, aarush: 0 };
let roundCount = 0;
let currentSettlements = [];
let logsHTML = '<div class="log-entry" style="text-align: center;">No rounds logged yet.</div>';

let db, gameRef;
let useFirebase = false;
let currentRoomId = null;
let roomUnsubscribe = null;

// If Firebase cannot be initialized, fall back to local mode safely.
function loadLocalData() {
    useFirebase = false;
    console.warn('Firebase unavailable — running in Local Mode.');
    try {
        renderUI();
        const logContainer = document.getElementById('log-container');
        if (logContainer) logContainer.innerHTML = logsHTML;
        updatePayouts();
    } catch (err) {
        console.error('Error while loading local data:', err);
    }
}

// --- 3. FIREBASE SETUP (LOAD FROM RUNTIME JSON WITH SAFETY NET) ---
async function initFirebaseFromFile() {
    try {
        // Attempt to fetch config from a Netlify serverless function
        const resp = await fetch('/.netlify/functions/firebase-config');
        if (!resp.ok) throw new Error('firebase-config.json not found');
        const firebaseConfig = await resp.json();

        const app = initializeApp(firebaseConfig);
        db = getDatabase(app);
        
        // Check for stored room code
        const savedRoom = localStorage.getItem('pokerRoomId');
        if (savedRoom) {
            document.getElementById('room-code-input').value = savedRoom;
            joinRoom(savedRoom);
        } else {
             console.log("No room code found. Waiting for user input.");
        }

    } catch (error) {
        console.error('Firebase connection failed:', error);
        alert('\u26a0\ufe0f Firebase connection failed! Falling back to Local Mode.');
        loadLocalData();
    }
}

function joinRoom(roomIdInput = null) {
    if (!db) {
        alert("Firebase not initialized yet. Please wait or check connection.");
        return;
    }

    const inputEl = document.getElementById('room-code-input');
    const roomId = roomIdInput || inputEl.value.trim().toUpperCase();

    if (!roomId) {
        alert("Please enter a Room Code!");
        return;
    }

    // Basic validation to prevent invalid paths
    if (!/^[A-Z0-9-]+$/.test(roomId)) {
        alert("Room Code must be alphanumeric (A-Z, 0-9) or dashes only!");
        return;
    }

    // Detach previous listener if exists
    if (roomUnsubscribe) {
        roomUnsubscribe();
        roomUnsubscribe = null;
    }

    currentRoomId = roomId;
    useFirebase = true;
    
    // Update UI
    document.getElementById('room-status').innerHTML = `<span class="current-room-badge">ROOM: ${roomId}</span>`;
    
    // Set Ref
    gameRef = ref(db, 'poker_rooms/' + roomId);

    // Listen
    roomUnsubscribe = onValue(gameRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
            players = data.players || [];
            balances = data.balances || {};
            roundCount = data.roundCount || 0;
            currentSettlements = data.currentSettlements || [];
            logsHTML = data.logsHTML || '<div class="log-entry" style="text-align: center;">No rounds logged yet.</div>';
            
            // Update Local state to match remote
            renderUI();
            const logContainer = document.getElementById('log-container');
            if (logContainer) logContainer.innerHTML = logsHTML;
            updatePayouts();
            
            // Save to localStorage as backup
            saveToLocalStorageOnly(); 
        } else {
            // New room - init with current local data or defaults if completely new
            console.log("New room or empty room. Syncing current local state to it.");
            syncToFirebase();
        }
    });
    
    // Remember room
    localStorage.setItem('pokerRoomId', roomId);
}

function syncToFirebase() {
    if (useFirebase && gameRef) {
        set(gameRef, {
            players,
            balances,
            roundCount,
            currentSettlements,
            logsHTML: document.getElementById('log-container').innerHTML
        }).catch(err => console.error("Sync failed:", err));
    }
}


// Start firebase initialization (non-blocking)
initFirebaseFromFile();

// ... Keep the rest of your code (Dark Mode Logic, etc.) exactly as it is below this point! ...
// --- Dark Mode Logic ---
function applyTheme(isDark) {
    const body = document.body;
    const toggleBtn = document.getElementById('theme-toggle');
    if (isDark) {
        body.classList.add('dark-mode');
        toggleBtn.innerText = '☀️ LIGHT';
    } else {
        body.classList.remove('dark-mode');
        toggleBtn.innerText = '🌙 DARK';
    }
}

function toggleTheme() {
    const isDark = document.body.classList.toggle('dark-mode');
    const toggleBtn = document.getElementById('theme-toggle');
    toggleBtn.innerText = isDark ? '☀️ LIGHT' : '🌙 DARK';
    try { localStorage.setItem('pokerTheme', isDark ? 'dark' : 'light'); } catch(e) {}
}

// --- Load Data ---
try {
    const savedTheme = localStorage.getItem('pokerTheme');
    if (savedTheme === 'dark') applyTheme(true);

    const savedPlayers = localStorage.getItem('pokerPlayers');
    if (savedPlayers) players = JSON.parse(savedPlayers);

    const savedBalances = localStorage.getItem('pokerBalances');
    if (savedBalances) balances = JSON.parse(savedBalances);

    const savedRoundCount = localStorage.getItem('pokerRoundCount');
    if (savedRoundCount) roundCount = parseInt(savedRoundCount);

    const savedSettlements = localStorage.getItem('pokerSettlements');
    if (savedSettlements) currentSettlements = JSON.parse(savedSettlements);

    const savedLogs = localStorage.getItem('pokerLogs');
    if (savedLogs) logsHTML = savedLogs;
} catch (error) {
    console.error("Local storage could not be accessed:", error);
}

window.onload = function() {
    renderUI();
    document.getElementById('log-container').innerHTML = logsHTML;
    updatePayouts(); 
};

function renderUI() {
    const cardsContainer = document.getElementById('player-cards');
    const inputsContainer = document.getElementById('round-inputs');
    
    cardsContainer.innerHTML = '';
    inputsContainer.innerHTML = '';

    players.forEach(p => {
        const capName = p.charAt(0).toUpperCase() + p.slice(1);
        const bal = balances[p];
        const balClass = bal > 0 ? 'positive' : (bal < 0 ? 'negative' : 'neutral');
        const balText = bal > 0 ? `+${bal}` : bal;

        cardsContainer.innerHTML += `
            <div class="card" onclick="showPlayerDetails('${p}')">
                <h3>${capName}</h3>
                <div class="balance ${balClass}">${balText}</div>
                <div class="card-hint">TAP FOR BREAKDOWN</div>
            </div>
        `;

        inputsContainer.innerHTML += `
            <div class="input-group">
                <label for="inp-${p}">${capName}:</label>
                <input type="number" id="inp-${p}" placeholder="0" value="0" 
                       onfocus="if(this.value==='0') this.value='';" 
                       onblur="if(this.value==='') this.value='0';">
            </div>
        `;
    });
}

function addNewPlayer() {
    const inputEl = document.getElementById('new-player-name');
    const name = inputEl.value.trim().toLowerCase();

    if (!name) return;
    if (players.includes(name)) {
        alert("Player already exists!");
        return;
    }

    players.push(name);
    balances[name] = 0;
    inputEl.value = '';

    renderUI();
    saveData();
}

// --- Remove Player Logic ---
function removePlayer(playerName) {
    if (balances[playerName] !== 0) {
        alert(`ERROR: Cannot remove ${playerName.toUpperCase()} because their balance is not 0. Settle their debts first so the game stays balanced!`);
        return;
    }
    if (players.length <= 2) {
        alert("You need at least two players for a game!");
        return;
    }
    
    if (confirm(`Are you sure you want to permanently remove ${playerName.toUpperCase()} from the table?`)) {
        players = players.filter(p => p !== playerName);
        delete balances[playerName];
        closeModal();
        renderUI();
        updatePayouts();
        saveData();
    }
}

function saveData() {
    saveToLocalStorageOnly();
    syncToFirebase();
}

function saveToLocalStorageOnly() {
    try {
        localStorage.setItem('pokerPlayers', JSON.stringify(players));
        localStorage.setItem('pokerBalances', JSON.stringify(balances));
        localStorage.setItem('pokerRoundCount', roundCount);
        localStorage.setItem('pokerSettlements', JSON.stringify(currentSettlements));
        localStorage.setItem('pokerLogs', document.getElementById('log-container').innerHTML);
    } catch (error) {
        console.error("Could not save data:", error);
    }
}


function resetGame() {
    if (confirm("Permanently delete all logs and start over?")) {
        try { 
            localStorage.removeItem('pokerPlayers');
            localStorage.removeItem('pokerBalances');
            localStorage.removeItem('pokerRoundCount');
            localStorage.removeItem('pokerSettlements');
            localStorage.removeItem('pokerLogs');
        } catch(e) {}
        location.reload(); 
    }
}

function submitRound() {
    let total = 0;
    let roundData = {};

    for (let p of players) {
        const val = parseInt(document.getElementById(`inp-${p}`).value) || 0;
        roundData[p] = val;
        total += val;
    }

    if (total !== 0) {
        alert(`ERROR! The round does not balance to 0.\nTotal: ${total}¢\nFix the math!`);
        return;
    }

    if (Object.values(roundData).every(v => v === 0)) return;

    for (let p of players) {
        balances[p] += roundData[p];
    }
    roundCount++;

    updatePayouts();
    logHistory(roundData);
    
    renderUI();
    saveData();
}

function updatePayouts() {
    let debtors = [];
    let creditors = [];
    currentSettlements = []; 

    let tempBalances = { ...balances };

    for (let player in tempBalances) {
        if (tempBalances[player] < 0) {
            debtors.push({ name: player, amount: Math.abs(tempBalances[player]) });
        } else if (tempBalances[player] > 0) {
            creditors.push({ name: player, amount: tempBalances[player] });
        }
    }

    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);

    let displayLines = [];
    let i = 0; let j = 0; 

    while (i < debtors.length && j < creditors.length) {
        let debtor = debtors[i];
        let creditor = creditors[j];
        let amountToSettle = Math.min(debtor.amount, creditor.amount);

        currentSettlements.push({
            debtor: debtor.name,
            creditor: creditor.name,
            amount: amountToSettle
        });

        const capDebtor = debtor.name.charAt(0).toUpperCase() + debtor.name.slice(1);
        const capCreditor = creditor.name.charAt(0).toUpperCase() + creditor.name.slice(1);

        displayLines.push(`<strong>${capDebtor}</strong> OWES <strong>${capCreditor}</strong> <span class="negative">${amountToSettle}¢</span>`);

        debtor.amount -= amountToSettle;
        creditor.amount -= amountToSettle;

        if (debtor.amount === 0) i++;
        if (creditor.amount === 0) j++;
    }

    const container = document.getElementById('payout-container');
    const copyBtn = document.getElementById('copy-btn');
    
    if (displayLines.length === 0) {
        container.innerHTML = '<span>All squared up!</span>';
        copyBtn.style.display = 'none'; 
    } else {
        container.innerHTML = displayLines.join('<br><br>');
        copyBtn.style.display = 'inline-block'; 
    }
}

function copySummary() {
    if (currentSettlements.length === 0) return;

    let textToCopy = "♠️ Poker Ledger Summary ♣️\n\n";
    currentSettlements.forEach(s => {
        const capD = s.debtor.charAt(0).toUpperCase() + s.debtor.slice(1);
        const capC = s.creditor.charAt(0).toUpperCase() + s.creditor.slice(1);
        textToCopy += `💸 ${capD} owes ${capC} ${s.amount}¢\n`;
    });

    navigator.clipboard.writeText(textToCopy).then(() => {
        const btn = document.getElementById('copy-btn');
        btn.innerText = "✅ COPIED TO CLIPBOARD!";
        setTimeout(() => { btn.innerText = "📋 COPY TEXT SUMMARY"; }, 2000);
    }).catch(err => {
        alert("Couldn't copy text. Your browser might block this feature.");
        console.error("Copy failed", err);
    });
}

function showPlayerDetails(playerName) {
    const modal = document.getElementById('player-modal');
    const title = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    
    const capName = playerName.charAt(0).toUpperCase() + playerName.slice(1);
    title.innerText = `${capName}'S DEBTS`;

    let details = currentSettlements.filter(s => s.debtor === playerName || s.creditor === playerName);
    
    const bal = balances[playerName];
    const balClass = bal > 0 ? 'positive' : (bal < 0 ? 'negative' : 'neutral');
    const balText = bal > 0 ? `+${bal}` : bal;

    let html = `<div class="modal-net">NET: <span class="${balClass}">${balText}¢</span></div>`;
    
    if (bal === 0) {
        html += '<div style="text-align: center;">PERFECTLY BALANCED.</div>';
    } else if (details.length === 0) {
        html += '<div style="text-align: center;">NO INDIVIDUAL DEBTS.</div>';
    } else {
        details.forEach(s => {
            const capD = s.debtor.charAt(0).toUpperCase() + s.debtor.slice(1);
            const capC = s.creditor.charAt(0).toUpperCase() + s.creditor.slice(1);
            
            if (s.debtor === playerName) {
                html += `
                <div class="breakdown-row row-owes">
                    <span>🔴 OWES ${capC}</span>
                    <span class="negative">${s.amount}¢</span>
                </div>`;
            } else {
                html += `
                <div class="breakdown-row row-owed">
                    <span>🟢 OWED BY ${capD}</span>
                    <span class="positive">${s.amount}¢</span>
                </div>`;
            }
        });
    }
    
    // Add the remove button
    html += `<button class="remove-player-btn" onclick="removePlayer('${playerName}')">🗑️ REMOVE ${capName}</button>`;
    
    body.innerHTML = html;
    modal.style.display = 'block';
}

function closeModal() {
    document.getElementById('player-modal').style.display = 'none';
}

window.onclick = function(event) {
    const modal = document.getElementById('player-modal');
    if (event.target == modal) {
        modal.style.display = "none";
    }
}

function logHistory(roundData) {
    const container = document.getElementById('log-container');
    
    if (roundCount === 1 || container.innerHTML.includes("No rounds logged yet")) {
        container.innerHTML = '';
    }
    
    let detailsString = players.map(p => {
        let val = roundData[p];
        let capName = p.charAt(0).toUpperCase() + p.slice(1);
        let formatVal = val > 0 ? `<span class="positive">+${val}</span>` : (val < 0 ? `<span class="negative">${val}</span>` : val);
        return `${capName}: ${formatVal}¢`;
    }).join(' | ');

    const logEntry = document.createElement('div');
    logEntry.className = 'log-entry';
    logEntry.innerHTML = `
        <div style="margin-bottom: 5px;">
            <strong>ROUND ${roundCount}</strong> 
            <span class="log-time">${new Date().toLocaleTimeString()}</span>
        </div>
        ${detailsString}
    `;
    container.insertBefore(logEntry, container.firstChild);
}