# SyncDoc Backend

Collaborative Document Engine Backend built with Node.js, Express, TypeScript, MongoDB/Mongoose, Yjs, and `ws`.

## Prerequisites
- Node.js 20+
- MongoDB 7+ running locally on `mongodb://127.0.0.1:27017` (or set `MONGODB_URI` in `.env`, or set `MONGODB_IN_MEMORY=true` for zero-setup local testing).

## Installation
```bash
cd backend
npm install
cp .env.example .env
```

## Running the Backend
Development mode (auto-reload):
```bash
npm run dev
```

Production build & start:
```bash
npm run build
npm start
```

- REST API: `http://localhost:5000/api`
- Yjs WebSocket Server: `ws://localhost:1234`

## Running Tests
```bash
# Run all tests (AST validation, block locking, 10-client stress test, E2E API + MongoDB + Yjs persistence)
npm test

# Individual suites
npm run test:ast
npm run test:locks
npm run test:stress
npm run test:e2e
```
