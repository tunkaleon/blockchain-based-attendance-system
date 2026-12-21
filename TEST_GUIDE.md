# Stage 4: Testing guide (8 test cases)

## Get ready (once)
1. Open the folder `D:\HAIP_BTech\BlockChain\attendance_system` in VS Code.
2. Right-click `frontend/index.html` and choose **Open with Live Server** (it opens in Chrome at http://127.0.0.1:5500).
3. In MetaMask you need 3 accounts on **Sepolia**:
   - **Account A = Administrator**: 0x3F4b...3f6b (the one that deployed).
   - **Account B = Lecturer**: a second account. Send it about **0.02 Sepolia ETH** from Account A so it can pay gas.
   - **Account C = Stranger**: a third account (no ETH needed; the page blocks it before MetaMask opens).
4. Press **Windows + Shift + S** to take each screenshot and save it into `attendance_system\screenshots\` with the name shown.

## The tests
| # | Account | What to do | Expected | Screenshot name |
|---|---|---|---|---|
| 1 | A (admin) | Connect Wallet. Register Lecturer: paste Account B's address, name "Dr Banda". Confirm in MetaMask. | Green "confirmed", Lecturers = 1 | 01_register_lecturer.png |
| 2 | A (admin) | Register Student: "Leon Tunka", "BTech IT". Then a second student, e.g. "Mary Phiri". | Green "confirmed", log says Student ID 1 and 2 | 02_register_student.png |
| 3 | B (lecturer) | Click Switch Account and pick B (role should say Lecturer). Create Session: "Blockchain 101 - Week 5". | Green "confirmed", log says Session ID 1 | 03_create_session.png |
| 4 | B (lecturer) | Mark Present: Session 1, Student 1. | Green "confirmed", Attendance records = 1 | 04_mark_present.png |
| 5 | B (lecturer) | Mark Present again: Session 1, Student 1. | Red: "Student already marked present in this session" | 05_duplicate_rejected.png |
| 6 | C (stranger) | Switch Account to C (role = Viewer). Mark Present: Session 1, Student 2. | Red: "Only a registered lecturer can do this" | 06_unauthorized_rejected.png |
| 7 | any | Student Attendance Records: search Student ID 1. | Leon Tunka's sessions are listed | 07_student_records.png |
| 8 | any | Session Attendance Records: search Session ID 1. | Students present in session 1 are listed | 08_session_records.png |

Extra screenshots that help the report:
- 09_etherscan_deploy.png: the deployment transaction on Sepolia Etherscan (link in deployment_record.md).
- 10_etherscan_events.png: the contract's **Events** tab on Etherscan showing AttendanceMarked.
- 11_remix_deploy.png: Remix with the deployed contract (if you still have it open).
- Optional: Mark Present with Student ID 99 shows "Unknown student ID".

If MetaMask shows a red "this transaction may fail" warning, press Reject: the page already checked it.
