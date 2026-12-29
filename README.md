# CareerPilot AI — Smart Resume Analyzer & Interview Assistant

A full-stack recruitment and career platform built with **React**, **Spring Boot**, **PostgreSQL**, and a **FastAPI NLP microservice**. It analyzes PDF/DOCX resumes against target **Job Descriptions (JD)**, computes an explainable match score, identifies skill gaps, generates **1-on-1 interview questions grouped by JD headings**, tracks uploaded resumes, connects users to major job platforms, and provides an interactive **AI Career Coach**.

---

## Features

- **Resume Parsing & ATS Check** — Extracts text, contact info, sections, and technical skills from PDF and DOCX resumes.
- **Job Description (JD) Match Score** — Combines **Skill Match (55%)**, **TF-IDF Keyword Cosine Similarity (25%)**, and **ATS Completeness (20%)** into a 0–100 score with verdict (*Strong / Good / Moderate / Low Match*).
- **Matched vs. Missing Skills** — Highlights exact strengths and gaps between a candidate's resume and the target JD.
- **Tailored 1-on-1 Interview Questions** — Auto-generates categorized interview questions grouped by resume skills, missing-skill gaps, JD headings, and projects/experience.
- **My Resumes (Saved History)** — Stores uploaded resumes per authenticated user so any previous resume can be re-analyzed against a new JD in one click.
- **Job Platform Deep-Links** — Search & apply directly on **LinkedIn**, **Naukri**, **Internshala**, **Unstop**, **Indeed**, and **Wellfound** by role, company, and location.
- **AI Career Coach** — Interactive coach tied directly to your resume analysis, skills, and JD gaps for study plans, score tips, project ideas, interview prep, and resume summaries.
- **Secure Authentication** — JWT-based authentication with BCrypt password hashing and role support (`CANDIDATE` / `RECRUITER`).

---

## Architecture

```mermaid
flowchart LR
  UI["React + Vite Frontend (:5173)"] -->|/api/v1| API["Spring Boot API (:8080)"]
  UI -->|/ai-api| AI["FastAPI NLP Service (:8000)"]
  API --> DB[("PostgreSQL (:5433)")]
  API --> AI
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, Axios, Lucide Icons |
| Backend | Java 21, Spring Boot, Spring Security, JWT, JPA/Hibernate |
| Database | PostgreSQL (H2 for tests) |
| AI / NLP Service | Python 3.12, FastAPI, Uvicorn, pypdf, python-docx, TF-IDF Cosine Similarity |

---

## Quick Start (Local)

### 1. Start the AI Service
```powershell
cd ai-service
python -m venv venv
.\venv\Scripts\pip install -r requirements.txt
.\venv\Scripts\uvicorn main:app --host 127.0.0.1 --port 8000
```

### 2. Start the Spring Boot Backend
Make sure PostgreSQL is running, then run:
```powershell
cd backend/careerpilot-api
.\start-backend.ps1
```
*(Prompts for your PostgreSQL password and starts on `http://localhost:8080`. Or set `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, and `JWT_SECRET` manually and run `.\mvnw.cmd spring-boot:run`.)*

### 3. Start the Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**, sign up as a candidate, upload a resume, paste a job description, and explore the dashboard.

---

## Free Preview Deployment

The root `render.yaml` defines a Render Blueprint for the static frontend, Spring Boot API, FastAPI AI service, and PostgreSQL database.

1. Push the repository to GitHub and sign in to [Render](https://dashboard.render.com/).
2. Select **New** → **Blueprint**, connect this repository, and apply the `render.yaml` configuration.
3. Wait for the frontend, API, AI service, and database to finish deploying. Use the frontend's `onrender.com` URL as the demo link.

This free configuration is for preview use, not dependable long-term hosting. Render free web services sleep after 15 minutes without traffic and can take about a minute to wake. Free PostgreSQL expires after 30 days, and uploaded resume files on a free service's local disk are not persistent across restarts or redeploys. Do not upload sensitive real resumes to this preview. See [Render's free service limits](https://render.com/docs/free).

---

## Author

Built by **Panjala Pavan** — [GitHub](https://github.com/panjalapavan03)
