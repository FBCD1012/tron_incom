# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Tron blockchain income tracking application with a React frontend, Express backend, and Solidity smart contracts.

## Commands

### Frontend (React + TypeScript + Vite)
```bash
cd frontend
pnpm install    # Install dependencies
pnpm dev        # Start development server
pnpm build      # Build for production
pnpm lint       # Run ESLint
pnpm check      # TypeScript type check
```

### Backend (Express + Node.js)
```bash
cd backend
pnpm install
pnpm dev        # Start server (src/server.js)
```

### Smart Contracts (Foundry)
```bash
cd contracts
forge build     # Compile contracts
forge test      # Run tests
forge fmt       # Format code
forge snapshot  # Gas snapshots
```

## Architecture

- **frontend/**: React 18 + TypeScript + Vite + TailwindCSS + Zustand (state) + React Router
- **backend/**: Express.js + TronWeb for Tron blockchain interaction
- **contracts/**: Solidity smart contracts using Foundry

The frontend communicates with the backend via REST API. The backend uses TronWeb to interact with Tron blockchain for income tracking.
