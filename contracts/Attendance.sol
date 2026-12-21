// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title  Student Attendance Management (University of People)
/// @notice Admin registers lecturers. Admin or lecturers register students.
///         Lecturers create attendance sessions and mark students present.
///         Anyone can read attendance by student or by session.
contract Attendance {

    // ---------- Data types ----------

    struct Lecturer {
        string  name;
        bool    registered;
    }

    struct Student {
        uint256 id;          // unique student ID, given by the contract
        string  name;
        string  programme;
        bool    registered;
    }

    struct Session {
        uint256 id;
        string  courseName;
        address lecturer;    // lecturer who created the session
        uint256 createdAt;
        bool    exists;
    }

    struct AttendanceRecord {
        uint256 sessionId;
        uint256 studentId;
        address markedBy;
        uint256 timestamp;
    }

    // ---------- State ----------

    address public admin;

    mapping(address => Lecturer) public lecturers;
    address[] public lecturerList;

    mapping(uint256 => Student) public students;
    uint256 public studentCount;          // last student ID given out

    mapping(uint256 => Session) public sessions;
    uint256 public sessionCount;          // last session ID given out

    AttendanceRecord[] private records;
    mapping(uint256 => mapping(uint256 => bool)) public isPresent;   // sessionId => studentId => present?
    mapping(uint256 => uint256[]) private recordsByStudent;          // studentId => record indexes
    mapping(uint256 => uint256[]) private recordsBySession;          // sessionId => record indexes

    // ---------- Events ----------

    event LecturerRegistered(address indexed lecturer, string name);
    event StudentRegistered(uint256 indexed studentId, string name, string programme, address indexed registeredBy);
    event SessionCreated(uint256 indexed sessionId, string courseName, address indexed lecturer);
    event AttendanceMarked(uint256 indexed sessionId, uint256 indexed studentId, address indexed lecturer, uint256 timestamp);

    // ---------- Access control ----------

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only the administrator can do this");
        _;
    }

    modifier onlyLecturer() {
        require(lecturers[msg.sender].registered, "Only a registered lecturer can do this");
        _;
    }

    modifier onlyAdminOrLecturer() {
        require(
            msg.sender == admin || lecturers[msg.sender].registered,
            "Only the administrator or a lecturer can do this"
        );
        _;
    }

    constructor() {
        admin = msg.sender;   // the account that deploys is the administrator
    }

    // ---------- Registration ----------

    function registerLecturer(address _lecturer, string calldata _name) external onlyAdmin {
        require(_lecturer != address(0), "Invalid lecturer address");
        require(bytes(_name).length > 0, "Lecturer name is required");
        require(!lecturers[_lecturer].registered, "Lecturer is already registered");

        lecturers[_lecturer] = Lecturer(_name, true);
        lecturerList.push(_lecturer);
        emit LecturerRegistered(_lecturer, _name);
    }

    function registerStudent(string calldata _name, string calldata _programme)
        external
        onlyAdminOrLecturer
        returns (uint256)
    {
        require(bytes(_name).length > 0, "Student name is required");

        studentCount++;                       // IDs start at 1 and never repeat
        students[studentCount] = Student(studentCount, _name, _programme, true);
        emit StudentRegistered(studentCount, _name, _programme, msg.sender);
        return studentCount;
    }

    // ---------- Sessions and attendance ----------

    function createSession(string calldata _courseName) external onlyLecturer returns (uint256) {
        require(bytes(_courseName).length > 0, "Course name is required");

        sessionCount++;
        sessions[sessionCount] = Session(sessionCount, _courseName, msg.sender, block.timestamp, true);
        emit SessionCreated(sessionCount, _courseName, msg.sender);
        return sessionCount;
    }

    function markPresent(uint256 _sessionId, uint256 _studentId) external onlyLecturer {
        require(sessions[_sessionId].exists, "Session does not exist");
        require(sessions[_sessionId].lecturer == msg.sender, "Only the lecturer of this session can mark it");
        require(students[_studentId].registered, "Unknown student ID");
        require(!isPresent[_sessionId][_studentId], "Student already marked present in this session");

        isPresent[_sessionId][_studentId] = true;
        records.push(AttendanceRecord(_sessionId, _studentId, msg.sender, block.timestamp));
        uint256 index = records.length - 1;
        recordsByStudent[_studentId].push(index);
        recordsBySession[_sessionId].push(index);

        emit AttendanceMarked(_sessionId, _studentId, msg.sender, block.timestamp);
    }

    // ---------- Read functions (free, no gas) ----------

    function isLecturer(address _account) external view returns (bool) {
        return lecturers[_account].registered;
    }

    function getLecturerCount() external view returns (uint256) {
        return lecturerList.length;
    }

    function getStudent(uint256 _studentId) external view returns (Student memory) {
        require(students[_studentId].registered, "Unknown student ID");
        return students[_studentId];
    }

    function getSession(uint256 _sessionId) external view returns (Session memory) {
        require(sessions[_sessionId].exists, "Session does not exist");
        return sessions[_sessionId];
    }

    function getStudentAttendance(uint256 _studentId) external view returns (AttendanceRecord[] memory) {
        require(students[_studentId].registered, "Unknown student ID");
        uint256[] storage idx = recordsByStudent[_studentId];
        AttendanceRecord[] memory result = new AttendanceRecord[](idx.length);
        for (uint256 i = 0; i < idx.length; i++) {
            result[i] = records[idx[i]];
        }
        return result;
    }

    function getSessionAttendance(uint256 _sessionId) external view returns (AttendanceRecord[] memory) {
        require(sessions[_sessionId].exists, "Session does not exist");
        uint256[] storage idx = recordsBySession[_sessionId];
        AttendanceRecord[] memory result = new AttendanceRecord[](idx.length);
        for (uint256 i = 0; i < idx.length; i++) {
            result[i] = records[idx[i]];
        }
        return result;
    }

    function getTotalRecords() external view returns (uint256) {
        return records.length;
    }
}
