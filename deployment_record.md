# Stage 2: Deployment record (Sepolia)

| Item | Value |
|---|---|
| Network | Ethereum Sepolia test network (chain ID 11155111) |
| Tool | Remix IDE, Injected Provider - MetaMask |
| Contract | Attendance (contracts/Attendance.sol), Solidity ^0.8.20 |
| Contract address | 0xDF2D708c1b5293a472E16bB98E46AfC5526d42FD |
| Deployment tx hash | 0x6f76a9a53897447a6191d8370b778adb698f4a073d2ed8b1c3db44f7d7831675 |
| Deployer / administrator | 0x3F4b36B6b29FCB80d0dD5B55764A30b8232a3f6b |
| Block | 12321240 (12 Dec 2026, 08:38:36 UTC) |
| Status | Success |
| ABI | Attendance_ABI.json (also inside frontend/contract.js) |

Explorer links:
- Transaction: https://sepolia.etherscan.io/tx/0x6f76a9a53897447a6191d8370b778adb698f4a073d2ed8b1c3db44f7d7831675
- Contract: https://sepolia.etherscan.io/address/0xDF2D708c1b5293a472E16bB98E46AfC5526d42FD

Checked on-chain: transaction status = success, contract code is present at the address,
admin() returns the deployer, and studentCount(), sessionCount(), getLecturerCount() all return 0.
