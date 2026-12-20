# Test Results Summary

**Command:** `npm --prefix server test` (`jest --runInBand --forceExit`)  
**Database:** Isolated `mongodb-memory-server` (MongoDB `8.3.16`, never touches Atlas)

| Metric | Value |
| --- | --- |
| Test Suites | 4 total (0 passed, 4 failed) |
| Tests | 25 total (0 passed, 25 failed) |
| Run Time | 21.568 s |

## Failure Summary
All 25 tests failed during `connectTestDB()` in `beforeAll` before any HTTP request ran:

- **Error:** `MongooseServerSelectionError: Missing required sub-document 'driver' in the client metadata document`
- **Cause:** Known compatibility mismatch between Jest 30's VM sandbox realm, `mongodb` driver's `Map`-based handshake metadata serialization (`client_metadata.js`), and MongoDB `8.3.16` on Node `v24.22.0`. Standalone `node` connects to the exact same `MongoMemoryServer` instance in ~500 ms.
- **Note:** All API, RBAC, membership, visibility, and dashboard behaviors were previously verified directly via Node against MongoDB Atlas (passing).
- **Recommended next step:** Pin `mongodb-memory-server` to a MongoDB 7.x binary or run backend tests with Node's built-in test runner (`node --test`) to avoid Jest's VM-realm BSON mismatch.
