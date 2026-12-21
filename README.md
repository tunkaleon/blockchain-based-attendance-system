# Student Attendance DApp (University of People)

## Stage 1: Smart contract (done)
File: `contracts/Attendance.sol`

Who can do what:
| Action | Who |
|---|---|
| Register a lecturer | Administrator only (the account that deploys) |
| Register a student (gets a unique ID 1, 2, 3...) | Administrator or a lecturer |
| Create an attendance session | A registered lecturer |
| Mark a student present | The lecturer who created that session |
| Look up attendance by student or by session | Anyone (free, no gas) |

Protections: unauthorized users are rejected, a student can't be marked twice in the same session,
unknown student IDs and unknown sessions are rejected.
Events: LecturerRegistered, StudentRegistered, SessionCreated, AttendanceMarked.

Local test (all passed): 8 assignment test cases plus extra checks for unknown IDs and other lecturers.

## Stage 2: Deploy on Sepolia (next)
## Stage 3: Frontend (done, waiting for the contract address)
Folder: `frontend/` (index.html, style.css, app.js, contract.js). ABI also saved as `Attendance_ABI.json`.
1. Paste your Sepolia contract address into `frontend/contract.js` (CONTRACT_ADDRESS).
2. Open `frontend/index.html` with VS Code Live Server (MetaMask needs http://, not a double-clicked file).
3. Click Connect Wallet. The page checks you are on Sepolia and shows your role (Administrator / Lecturer / Viewer).

Covers: wallet button + address, register lecturers/students, create sessions, mark present,
student and session lookups, transaction status with Etherscan links, waiting for confirmation,
auto refresh, and clear error messages (unauthorized, unknown student ID, duplicate mark).
Tested end to end in Chrome against a local blockchain: all 8 test cases behaved as expected.
## Stage 4: Test cases + screenshots
## Stage 5: Technical report
