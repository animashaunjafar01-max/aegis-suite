# Aegis Maintain — Deployment Guide

## Backend (FastAPI)
1. Activate Python environment:
   ```powershell
   cd "<project-root>"
   .\aegis_tf\Scripts\activate
   ```
2. Start FastAPI server:
   ```powershell
   cd "Predictive Maintenance Systems --Aegis Maintain\src\API"
   python -m uvicorn main:app --host 0.0.0.0 --port 8000
   ```

## Frontend (React)
1. Build production files:
   ```powershell
   cd frontend
   npm install
   npm run build
   ```
2. Serve static files (choose one):
   - With `serve` (recommended for quick test):
     ```powershell
     npm install -g serve
     serve -s build
     ```
   - Or deploy `frontend/build` to any static host (Netlify, Vercel, nginx, etc).

## Full-stack (Docker, optional)
- Ask for a Dockerfile if you want containerized deployment.

## API Endpoints
- Backend: http://127.0.0.1:8000
- Frontend: http://localhost:3000 (dev) or as served above

## Troubleshooting
- If API shows OFFLINE, ensure FastAPI is running and CORS is enabled.
- For production, use a process manager (e.g., pm2, systemd) for backend.

---
For advanced deployment (cloud, HTTPS, domain, etc.), request a custom guide.