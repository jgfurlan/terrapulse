# TerraPulse

Geospatial satellite monitoring system.

## Project Structure
- `/frontend`: Next.js 15 application (Dashboard, Map, Alerts, AI Chat)
- `/backend`: FastAPI Python application
- `/database`: PostGIS initialization scripts

## Setup Instructions

1. Ensure Docker and Docker Compose are installed.
2. Clone the repository.
3. Copy the environment files (they are pre-configured for Docker):
   ```bash
   cp frontend/.env.example frontend/.env
   cp backend/.env.example backend/.env
   ```
4. Start the application using Docker Compose:
   ```bash
   docker-compose up --build
   ```
5. Access the applications:
   - Frontend: http://localhost:3000
   - Backend API Docs: http://localhost:8000/docs
   - Database: localhost:5432 (User: postgres, Password: postgrespassword, DB: terrapulse)
