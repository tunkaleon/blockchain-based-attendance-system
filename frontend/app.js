// =====================================================================
//  AttendChain - Student Attendance DApp (frontend logic, ethers.js v6)
//  contract.js (loaded before this file) gives CONTRACT_ADDRESS,
//  CONTRACT_ABI, SEPOLIA_CHAIN_ID, SEPOLIA_CHAIN_HEX and ETHERSCAN.
// =====================================================================

let provider;          // connection to MetaMask
let signer;            // the connected account (signs transactions)
let contract;          // the Attendance contract object
let account;           // connected address

const $ = (id) => document.getElementById(id);

// ---------- Small helpers ----------

function shortAddr(a) {
    return a ? `${a.slice(0, 6)}...${a.slice(-4)}` : "";
}

function formatTime(ts) {
    return new Date(Number(ts) * 1000).toLocaleString();
}

function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (c) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
}

function toast(text, type = "info") {
    const t = $("toast");
    t.textContent = text;
    t.className = `toast show ${type}`;
    clearTimeout(t._timer);
    t._timer = setTimeout(() => (t.className = "toast"), 5000);
}

// Requirement 24: turn blockchain errors into a clear message
function readableError(error) {
    if (!error) return "Unknown error";
    if (error.code === "ACTION_REJECTED" || error.code === 4001 || error?.info?.error?.code === 4001) {
        return "You rejected the transaction in MetaMask.";
    }
    // Revert reason written in the contract with require(...).
    // Wallets nest errors differently, so look through the nested errors.
    const queue = [error];
    while (queue.length) {
        const e = queue.shift();
        if (!e || typeof e !== "object") continue;
        if (e.reason) return e.reason;
        if (e?.revert?.args?.[0]) return e.revert.args[0];
        queue.push(e.error, e.info?.error, e.cause, e.data);
    }
    const text = String(error.shortMessage || error.message || error);
    const match = text.match(/reason="([^"]+)"/) || text.match(/execution reverted:?\s*"?([^"(]+)/);
    return match ? match[1].trim() : text;
}

function setTxStatus(text, type = "info") {
    const el = $("transactionStatus");
    el.innerHTML = text;
    el.className = `tx-${type}`;
}

function logTx(text, type = "info") {
    const li = document.createElement("li");
    li.className = `tx-${type}`;
    li.innerHTML = `<span>${new Date().toLocaleTimeString()}</span> ${text}`;
    $("txLog").prepend(li);
}

// ---------- Wallet connection (requirements 8, 9, 17, 18) ----------

async function connectWallet() {
    try {
        if (!window.ethereum) {
            $("walletStatus").textContent = "MetaMask not detected";
            toast("Please install or enable MetaMask.", "error");
            return;
        }

        provider = new ethers.BrowserProvider(window.ethereum);
        await provider.send("eth_requestAccounts", []);

        // Requirement 18: make sure we are on Sepolia
        const onSepolia = await checkNetwork();
        if (!onSepolia) return;

        signer = await provider.getSigner();
        account = await signer.getAddress();
        $("walletStatus").textContent = shortAddr(account);
        $("walletStatus").title = account;
        $("connectWalletButton").textContent = "Connected";

        if (!ethers.isAddress(CONTRACT_ADDRESS)) {
            toast("Paste your deployed contract address into contract.js first.", "error");
            return;
        }
        // The contract on Sepolia must exist at this address
        const code = await provider.getCode(CONTRACT_ADDRESS);
        if (code === "0x") {
            toast("No contract found at CONTRACT_ADDRESS on Sepolia. Check contract.js.", "error");
            return;
        }

        contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        toast("Wallet connected to Sepolia.", "success");
        await showRole();
        await refreshAll();
    } catch (error) {
        console.error(error);
        $("walletStatus").textContent = "Connection failed";
        toast(readableError(error), "error");
    }
}

async function checkNetwork() {
    const network = await provider.getNetwork();
    if (network.chainId === SEPOLIA_CHAIN_ID) {
        $("networkStatus").textContent = "Sepolia ✓";
        $("networkStatus").className = "ok";
        return true;
    }
    $("networkStatus").textContent = `Wrong network (chain ${network.chainId})`;
    $("networkStatus").className = "bad";
    toast("Please switch MetaMask to the Sepolia test network.", "error");
    try {
        // Ask MetaMask to switch to Sepolia for the user
        await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: SEPOLIA_CHAIN_HEX }]
        });
    } catch (e) {
        console.warn("Network switch not done", e);
    }
    return false;
}

async function switchAccount() {
    if (!window.ethereum) return toast("MetaMask not detected.", "error");
    try {
        await window.ethereum.request({
            method: "wallet_requestPermissions",
            params: [{ eth_accounts: {} }]
        });
        await connectWallet();
    } catch (error) {
        toast(readableError(error), "error");
    }
}

// Show whether the connected account is admin, lecturer or neither
async function showRole() {
    const admin = await contract.admin();
    const lecturer = await contract.isLecturer(account);
    let role = "Viewer (not registered)";
    if (account.toLowerCase() === admin.toLowerCase()) role = lecturer ? "Administrator + Lecturer" : "Administrator";
    else if (lecturer) {
        const info = await contract.lecturers(account);
        role = `Lecturer (${info.name})`;
    }
    $("roleStatus").textContent = role;
}

// ---------- Sending transactions (requirements 20, 22, 23) ----------

// fnName: contract function, args: its inputs, label: what to show the user
async function sendTransaction(fnName, args, label) {
    if (!contract) {
        toast("Connect your wallet first.", "error");
        return null;
    }
    try {
        // 1) Check first with a free simulated call, so errors such as
        //    "already marked" or "only a lecturer" show before paying gas.
        await contract[fnName].staticCall(...args);

        setTxStatus(`⏳ ${label}: please confirm in MetaMask...`, "pending");
        const tx = await contract[fnName](...args);

        const link = `<a href="${ETHERSCAN}/tx/${tx.hash}" target="_blank">${shortAddr(tx.hash)}</a>`;
        setTxStatus(`⏳ ${label}: waiting for confirmation... (tx ${link})`, "pending");
        logTx(`${label} sent, tx ${link}`, "pending");

        // 2) Requirement 22: wait until the transaction is mined
        const receipt = await tx.wait();

        setTxStatus(`✅ ${label}: confirmed in block ${receipt.blockNumber} (tx ${link})`, "success");
        logTx(`${label} confirmed in block ${receipt.blockNumber}`, "success");
        toast(`${label} successful!`, "success");

        // 3) Requirement 23: refresh information after success
        await refreshAll();
        return receipt;
    } catch (error) {
        console.error(error);
        const msg = readableError(error);
        setTxStatus(`❌ ${label} rejected: ${escapeHtml(msg)}`, "error");
        logTx(`${label} rejected: ${escapeHtml(msg)}`, "error");
        toast(msg, "error");
        return null;
    }
}

// Read an event (e.g. the new student ID) from a receipt
function eventArg(receipt, eventName, argName) {
    for (const log of receipt.logs) {
        try {
            const parsed = contract.interface.parseLog(log);
            if (parsed && parsed.name === eventName) return parsed.args[argName];
        } catch (_) { /* not our event */ }
    }
    return null;
}

// ---------- Forms ----------

$("lecturerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const address = $("lecturerAddress").value.trim();
    const name = $("lecturerName").value.trim();
    if (!ethers.isAddress(address)) return toast("Please enter a valid wallet address.", "error");
    const r = await sendTransaction("registerLecturer", [address, name], `Register lecturer ${name}`);
    if (r) e.target.reset();
    if (r) await showRole();
});

$("studentForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("studentName").value.trim();
    const programme = $("studentProgramme").value.trim();
    const r = await sendTransaction("registerStudent", [name, programme], `Register student ${name}`);
    if (r) {
        const id = eventArg(r, "StudentRegistered", "studentId");
        toast(`${name} registered with Student ID ${id}`, "success");
        logTx(`New student <b>${escapeHtml(name)}</b> has Student ID <b>${id}</b>`, "success");
        e.target.reset();
    }
});

$("sessionForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const course = $("sessionCourse").value.trim();
    const r = await sendTransaction("createSession", [course], `Create session "${course}"`);
    if (r) {
        const id = eventArg(r, "SessionCreated", "sessionId");
        toast(`Session created with Session ID ${id}`, "success");
        logTx(`New session <b>${escapeHtml(course)}</b> has Session ID <b>${id}</b>`, "success");
        e.target.reset();
    }
});

$("markForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const sessionId = $("markSessionId").value;
    const studentId = $("markStudentId").value;
    const r = await sendTransaction("markPresent", [sessionId, studentId],
        `Mark student ${studentId} present in session ${sessionId}`);
    if (r) {
        $("markStudentId").value = "";
        $("lookupSessionId").value = sessionId;
        await showSessionAttendance(sessionId);
    }
});

// ---------- Reading data (requirements 14, 15, 19, 21) ----------

function recordsTable(records, mode) {
    if (records.length === 0) return `<p class="empty">No attendance recorded yet.</p>`;
    // One compact row per record so it always fits inside the card
    const items = records.map((r) => {
        const id = mode === "student" ? r.sessionId : r.studentId;
        const attr = mode === "student" ? `data-session="${id}"` : `data-student="${id}"`;
        const label = mode === "student" ? "Session" : "Student";
        return `
        <li class="record">
            <span class="record-id">${label} #${id}</span>
            <span class="record-name" ${attr}></span>
            <span class="record-meta">&#10003; ${formatTime(r.timestamp)} &middot; by <span title="${r.markedBy}">${shortAddr(r.markedBy)}</span></span>
        </li>`;
    }).join("");
    return `<ul class="records">${items}</ul>`;
}

async function fillNames(container) {
    for (const cell of container.querySelectorAll("[data-session]")) {
        const s = await contract.sessions(cell.dataset.session);
        cell.textContent = s.courseName;
    }
    for (const cell of container.querySelectorAll("[data-student]")) {
        const s = await contract.students(cell.dataset.student);
        cell.textContent = s.name;
    }
}

async function showStudentAttendance(studentId) {
    const box = $("studentResult");
    if (!contract) return toast("Connect your wallet first.", "error");
    box.innerHTML = "Loading...";
    try {
        const student = await contract.getStudent(studentId);           // requirement 19
        const records = await contract.getStudentAttendance(studentId); // requirement 21
        const sessions = Number(await contract.sessionCount());
        box.innerHTML = `
            <div class="profile">
                <b>${escapeHtml(student.name)}</b>
                <span>ID ${student.id} &middot; ${escapeHtml(student.programme || "No programme")}</span>
                <span class="badge">${records.length} of ${sessions} sessions attended</span>
            </div>
            ${recordsTable(records, "student")}`;
        await fillNames(box);
    } catch (error) {
        box.innerHTML = `<p class="error-text">❌ ${escapeHtml(readableError(error))}</p>`;
    }
}

async function showSessionAttendance(sessionId) {
    const box = $("sessionResult");
    if (!contract) return toast("Connect your wallet first.", "error");
    box.innerHTML = "Loading...";
    try {
        const session = await contract.getSession(sessionId);
        const records = await contract.getSessionAttendance(sessionId);
        const lecturer = await contract.lecturers(session.lecturer);
        box.innerHTML = `
            <div class="profile">
                <b>${escapeHtml(session.courseName)}</b>
                <span>Session ${session.id} &middot; ${escapeHtml(lecturer.name)} &middot; ${formatTime(session.createdAt)}</span>
                <span class="badge">${records.length} student(s) present</span>
            </div>
            ${recordsTable(records, "session")}`;
        await fillNames(box);
    } catch (error) {
        box.innerHTML = `<p class="error-text">❌ ${escapeHtml(readableError(error))}</p>`;
    }
}

$("studentLookupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    showStudentAttendance($("lookupStudentId").value);
});

$("sessionLookupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    showSessionAttendance($("lookupSessionId").value);
});

async function refreshAll() {
    if (!contract) return;
    try {
        const [lecturers, students, sessions, records] = await Promise.all([
            contract.getLecturerCount(),
            contract.studentCount(),
            contract.sessionCount(),
            contract.getTotalRecords()
        ]);
        $("statLecturers").textContent = lecturers;
        $("statStudents").textContent = students;
        $("statSessions").textContent = sessions;
        $("statRecords").textContent = records;

        // Student list
        let html = "";
        for (let i = 1; i <= Number(students); i++) {
            const s = await contract.students(i);
            html += `<li><span class="id">#${s.id}</span> ${escapeHtml(s.name)} <small>${escapeHtml(s.programme)}</small></li>`;
        }
        $("studentList").innerHTML = html ? `<ul class="list">${html}</ul>` : `<p class="empty">No students yet.</p>`;

        // Session list
        html = "";
        for (let i = 1; i <= Number(sessions); i++) {
            const s = await contract.sessions(i);
            html += `<li><span class="id">#${s.id}</span> ${escapeHtml(s.courseName)} <small>${formatTime(s.createdAt)}</small></li>`;
        }
        $("sessionList").innerHTML = html ? `<ul class="list">${html}</ul>` : `<p class="empty">No sessions yet.</p>`;

        // Refresh any open lookups
        if ($("lookupStudentId").value) await showStudentAttendance($("lookupStudentId").value);
        if ($("lookupSessionId").value) await showSessionAttendance($("lookupSessionId").value);
    } catch (error) {
        console.error(error);
        toast(readableError(error), "error");
    }
}

// ---------- Buttons and MetaMask events ----------

$("connectWalletButton").addEventListener("click", connectWallet);
$("switchAccountButton").addEventListener("click", switchAccount);
$("refreshButton").addEventListener("click", refreshAll);
$("contractAddress").textContent = CONTRACT_ADDRESS;

if (window.ethereum) {
    window.ethereum.on("accountsChanged", () => connectWallet());
    window.ethereum.on("chainChanged", () => window.location.reload());
}
