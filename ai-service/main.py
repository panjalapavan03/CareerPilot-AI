import math
import os
import re
from collections import Counter
from io import BytesIO

from docx import Document
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pypdf import PdfReader

app = FastAPI(
    title="CareerPilot AI Service",
    description="AI-powered resume analysis and job description matching service",
    version="3.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv("CORS_ALLOWED_ORIGINS", "*").split(",")
        if origin.strip()
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

TECHNICAL_SKILLS = [
    "python", "java", "javascript", "typescript", "c++", "c#", "go", "golang",
    "rust", "php", "ruby", "kotlin", "swift", "r",
    "html", "css", "tailwind", "bootstrap", "react", "next.js", "angular", "vue",
    "node.js", "express", "spring", "spring boot", "hibernate", "jpa",
    "fastapi", "django", "flask", "rest api", "graphql", "microservices",
    "sql", "mysql", "postgresql", "mongodb", "redis", "oracle", "sqlite",
    "machine learning", "deep learning", "artificial intelligence", "nlp",
    "natural language processing", "tensorflow", "pytorch", "scikit-learn",
    "pandas", "numpy", "data analysis", "data science",
    "git", "github", "docker", "kubernetes", "ci/cd", "jenkins", "linux",
    "aws", "azure", "gcp", "google cloud", "firebase",
    "power bi", "tableau", "excel", "agile", "scrum", "jira",
    "junit", "pytest", "selenium", "postman",
]

STOPWORDS = {
    "a", "an", "the", "and", "or", "but", "if", "then", "else", "for", "of", "to",
    "in", "on", "at", "by", "with", "from", "as", "is", "are", "was", "were", "be",
    "been", "being", "have", "has", "had", "do", "does", "did", "will", "would",
    "should", "could", "can", "may", "might", "must", "shall", "this", "that",
    "these", "those", "it", "its", "we", "our", "you", "your", "they", "their",
    "who", "whom", "which", "what", "where", "when", "why", "how", "all", "any",
    "both", "each", "few", "more", "most", "other", "some", "such", "no", "nor",
    "not", "only", "own", "same", "so", "than", "too", "very", "just", "about",
    "into", "over", "after", "under", "again", "further", "while", "using", "used",
    "work", "working", "experience", "required", "preferred", "strong", "good",
    "ability", "knowledge", "understanding", "skills", "skill", "role", "job",
    "position", "team", "company", "candidate", "years", "year", "plus", "etc",
    "including", "responsible", "responsibilities", "requirements", "qualifications",
}


def extract_skills(text_lower: str) -> list[str]:
    found = []
    for skill in TECHNICAL_SKILLS:
        # Use custom boundaries so symbols like c++, c#, node.js, ci/cd match accurately
        pattern = r"(?<![A-Za-z0-9])" + re.escape(skill) + r"(?![A-Za-z0-9])"
        if re.search(pattern, text_lower):
            found.append(skill)
    return found


def tokenize(text_lower: str) -> list[str]:
    tokens = re.findall(r"[a-z0-9+#.]{2,}", text_lower)
    return [t for t in tokens if t not in STOPWORDS and not t.isdigit()]


def compute_cosine_similarity(text_a: str, text_b: str) -> float:
    tokens_a = tokenize(text_a)
    tokens_b = tokenize(text_b)
    if not tokens_a or not tokens_b:
        return 0.0

    counts_a = Counter(tokens_a)
    counts_b = Counter(tokens_b)
    vocab = set(counts_a) | set(counts_b)

    # Lightweight IDF weighting across the 2-document pair + log TF
    dot = 0.0
    norm_a = 0.0
    norm_b = 0.0
    for term in vocab:
        tf_a = (1 + math.log(counts_a[term])) if term in counts_a else 0.0
        tf_b = (1 + math.log(counts_b[term])) if term in counts_b else 0.0
        df = (1 if term in counts_a else 0) + (1 if term in counts_b else 0)
        idf = math.log((2 + 1) / (df + 1)) + 1.0
        w_a = tf_a * idf
        w_b = tf_b * idf
        dot += w_a * w_b
        norm_a += w_a * w_a
        norm_b += w_b * w_b

    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return dot / (math.sqrt(norm_a) * math.sqrt(norm_b))


SKILL_QUESTION_BANK = {
    "java": "Explain the difference between HashMap and ConcurrentHashMap, and how Java manages memory with garbage collection.",
    "spring boot": "How does Spring Boot auto-configuration work, and how would you structure a REST API with proper exception handling?",
    "spring": "Explain dependency injection and bean scopes in Spring.",
    "jpa": "What is the N+1 query problem in JPA/Hibernate, and how do you solve it?",
    "hibernate": "How do lazy vs. eager loading and caching work in Hibernate?",
    "python": "How do Python decorators and generators work, and when would you use them?",
    "fastapi": "Why choose FastAPI over Flask or Django, and how does dependency injection work in FastAPI?",
    "django": "Explain Django's MVT architecture and how you optimize ORM queries.",
    "flask": "How do you structure a production Flask app with blueprints and error handling?",
    "javascript": "Explain event loop, promises, and async/await in JavaScript.",
    "typescript": "How do TypeScript interfaces differ from types, and how do generics improve type safety?",
    "react": "How do React hooks (useState, useEffect, useMemo) work, and how do you prevent unnecessary re-renders?",
    "next.js": "When would you choose SSR vs. SSG vs. CSR in Next.js?",
    "node.js": "How does Node.js handle concurrent requests on a single thread?",
    "sql": "What is the difference between INNER JOIN, LEFT JOIN, and window functions in SQL?",
    "postgresql": "How do indexes work in PostgreSQL, and when would you use EXPLAIN ANALYZE?",
    "mysql": "Explain ACID properties and transaction isolation levels in MySQL.",
    "mongodb": "When would you choose MongoDB over a relational database, and how do you design schema embedding vs. referencing?",
    "redis": "What caching strategies (cache-aside, write-through) have you used with Redis?",
    "rest api": "What makes a REST API well-designed, and how do you handle versioning, pagination, and status codes?",
    "graphql": "What are the trade-offs between GraphQL and REST APIs?",
    "microservices": "How do microservices communicate reliably, and how do you handle failures across services?",
    "docker": "Explain the difference between a Docker image, container, and volume, and how you shrink image sizes.",
    "kubernetes": "How do Deployments, Services, and Pods work together in Kubernetes?",
    "ci/cd": "Walk through a CI/CD pipeline you built or worked with from commit to deployment.",
    "aws": "Which AWS services have you used to deploy, store data, and monitor an application?",
    "azure": "How would you design a scalable web app deployment on Azure?",
    "gcp": "Which GCP services fit hosting a containerized backend and database?",
    "git": "How do you resolve merge conflicts and keep a clean Git commit history on a team?",
    "machine learning": "How do you prevent overfitting and choose the right evaluation metric for a model?",
    "deep learning": "Explain vanishing gradients and how regularization techniques like dropout help.",
    "nlp": "How do you convert raw text into numerical representations for semantic similarity or classification?",
    "natural language processing": "Compare TF-IDF, word embeddings, and transformer embeddings for matching tasks.",
    "scikit-learn": "How do you build a leak-free preprocessing and training pipeline in scikit-learn?",
    "tensorflow": "How do you optimize training performance and deploy a TensorFlow model?",
    "pytorch": "Explain the PyTorch training loop and why zero_grad() is required.",
    "power bi": "How do you model data and optimize DAX measures in Power BI?",
    "tableau": "How do you choose the right visualization and improve dashboard performance in Tableau?",
    "c++": "Explain RAII, smart pointers, and virtual functions in C++.",
    "c#": "Explain async/await and dependency injection in .NET / C#.",
    "linux": "How do you diagnose high CPU, memory usage, or a failing service on Linux?",
    "junit": "How do you isolate dependencies using mocks when writing JUnit tests?",
    "pytest": "How do pytest fixtures and parametrization make testing cleaner?",
    "postman": "How do you organize API tests and environments in Postman?",
    "agile": "How do you break down stories, estimate effort, and handle changing requirements in Agile/Scrum?",
    "scrum": "Describe a challenge you faced during a sprint and how your team resolved it.",
}


def extract_jd_headings(job_description: str) -> list[str]:
    """Extract clean section headings / focus areas from a job description."""
    known_headings = [
        ("responsibilities", "Role Responsibilities"),
        ("requirements", "Core Requirements"),
        ("qualifications", "Qualifications"),
        ("required skills", "Required Skills"),
        ("technical skills", "Technical Skills"),
        ("preferred", "Preferred Skills"),
        ("nice to have", "Preferred / Bonus Skills"),
        ("experience", "Relevant Experience"),
        ("education", "Education & Background"),
        ("about the role", "About the Role"),
        ("key skills", "Key Skills"),
        ("what you will do", "Day-to-Day Work"),
        ("what we're looking for", "What the Employer Wants"),
    ]
    found = []
    seen = set()

    # 1. Explicit short heading lines ending with ":" or matching known JD headings
    for raw_line in job_description.splitlines():
        line = raw_line.strip(" \t-*•:#")
        if not line or len(line) > 55:
            continue
        low = line.lower()
        if raw_line.strip().endswith(":") and 2 <= len(line.split()) <= 5:
            label = line.title()
            if label.lower() not in seen:
                seen.add(label.lower())
                found.append(label)
        else:
            for key, label in known_headings:
                if key in low and label.lower() not in seen:
                    seen.add(label.lower())
                    found.append(label)
                    break

    # 2. Fallback scan if JD is a single paragraph
    if not found:
        jd_lower = job_description.lower()
        for key, label in known_headings:
            if key in jd_lower and label.lower() not in seen:
                seen.add(label.lower())
                found.append(label)

    return found[:6]


def generate_interview_questions(
    detected_skills: list[str],
    matched_skills: list[str],
    missing_skills: list[str],
    jd_headings: list[str],
    section_results: dict[str, str],
) -> list[dict]:
    """Generate structured 1-on-1 interview questions grouped by JD-related headings."""
    groups = []

    # Group 1: Matched / Resume Core Skills
    core_skills = matched_skills if matched_skills else detected_skills
    if core_skills:
        core_questions = []
        for skill in core_skills[:4]:
            q_text = SKILL_QUESTION_BANK.get(
                skill,
                f"Walk through a real feature or problem you solved using {skill.title()}. What trade-offs did you make?",
            )
            core_questions.append({
                "question": q_text,
                "tag": skill.title(),
                "type": "Strength Check" if matched_skills else "Resume Skill",
            })
        groups.append({
            "heading": "Core Technical Skills (From Resume & JD)" if matched_skills else "Technical Skills (From Resume)",
            "description": "Verify hands-on depth in the candidate's listed skills.",
            "questions": core_questions,
        })

    # Group 2: Missing Skills / Skill Gap Check
    if missing_skills:
        gap_questions = []
        for skill in missing_skills[:4]:
            gap_questions.append({
                "question": (
                    f"This role asks for {skill.title()}, which isn't clearly highlighted on the resume. "
                    f"Have you used it or a similar tool, and how would you ramp up quickly?"
                ),
                "tag": skill.title(),
                "type": "Skill Gap",
            })
        groups.append({
            "heading": "Skill Gap & Readiness Check",
            "description": "Assess adaptability on requirements from the JD not listed on the resume.",
            "questions": gap_questions,
        })

    # Group 3: JD Heading-Specific Questions
    if jd_headings:
        jd_questions = []
        for heading in jd_headings[:4]:
            low = heading.lower()
            if "responsibilit" in low or "day-to-day" in low or "about the role" in low:
                q_text = f"Based on the '{heading}' section of the JD, describe a past project where you handled similar duties end-to-end."
            elif "qualif" in low or "require" in low or "looking for" in low:
                q_text = f"Looking at '{heading}' in the JD, which requirement are you strongest in and which would stretch you most?"
            elif "preferred" in low or "bonus" in low:
                q_text = f"For '{heading}', do you have exposure to any bonus tools or practices mentioned in the job description?"
            else:
                q_text = f"How does your background align with '{heading}' as described in this job posting?"
            jd_questions.append({
                "question": q_text,
                "tag": heading,
                "type": "JD Focus",
            })
        groups.append({
            "heading": "Job Description Focus Areas",
            "description": "Role-specific questions tied directly to the headings in the JD.",
            "questions": jd_questions,
        })

    # Group 4: Projects & Experience Deep-Dive
    proj_questions = []
    if section_results.get("Projects") == "Present":
        proj_questions.append({
            "question": "Pick your strongest project on the resume: what architecture did you choose, what broke during development, and how did you fix it?",
            "tag": "Projects",
            "type": "Deep Dive",
        })
    if section_results.get("Experience") == "Present":
        proj_questions.append({
            "question": "Tell me about a high-impact decision or bug fix from your recent experience. How did you measure success?",
            "tag": "Experience",
            "type": "Behavioral",
        })
    else:
        proj_questions.append({
            "question": "How do you debug an issue you've never seen before and verify that your fix doesn't break existing features?",
            "tag": "Problem Solving",
            "type": "Practical",
        })
    if section_results.get("Certifications") == "Present":
        proj_questions.append({
            "question": "Which concept from your certifications have you actually applied in a real project?",
            "tag": "Certifications",
            "type": "Verification",
        })
    if proj_questions:
        groups.append({
            "heading": "Projects, Experience & Problem Solving",
            "description": "Evaluate practical ownership, debugging mindset, and real-world impact.",
            "questions": proj_questions,
        })

    return groups


@app.get("/")
def home():
    return {
        "message": "Welcome to CareerPilot AI Service",
        "status": "running",
        "version": "3.0.0",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "CareerPilot AI",
    }


async def extract_text(file: UploadFile):
    filename = file.filename or ""
    extension = filename.lower().rsplit(".", 1)[-1]

    if extension not in ["pdf", "docx"]:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are supported",
        )

    file_bytes = await file.read()

    if len(file_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="File size must not exceed 10 MB",
        )

    try:
        if extension == "pdf":
            pdf = PdfReader(BytesIO(file_bytes))
            extracted_text = "\n".join(
                page.extract_text() or "" for page in pdf.pages
            )
        else:
            document = Document(BytesIO(file_bytes))
            extracted_text = "\n".join(
                paragraph.text for paragraph in document.paragraphs
            )
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Unable to read the resume file",
        )

    if not extracted_text.strip():
        raise HTTPException(
            status_code=400,
            detail="No readable text found in the resume",
        )

    return filename, extension, extracted_text


@app.post("/api/v1/resume/extract")
async def extract_resume(file: UploadFile = File(...)):
    filename, extension, extracted_text = await extract_text(file)

    return {
        "message": "Resume text extracted successfully",
        "fileName": filename,
        "fileType": extension.upper(),
        "characterCount": len(extracted_text),
        "extractedText": extracted_text,
    }


@app.post("/api/v1/resume/analyze")
async def analyze_resume(
    file: UploadFile = File(...),
    job_description: str = Form(""),
):
    filename, extension, resume_text = await extract_text(file)
    text_lower = resume_text.lower()

    # 1. Detect contact information
    email_pattern = r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"
    phone_pattern = r"(?<!\d)(?:\+?\d{1,3}[-.\s]?)?[6-9]\d{9}(?!\d)"

    email_found = bool(re.search(email_pattern, resume_text))
    phone_found = bool(re.search(phone_pattern, resume_text))

    # 2. Detect resume sections
    section_keywords = {
        "Skills": ["skills", "technical skills", "core competencies"],
        "Education": ["education", "academic background", "qualification"],
        "Experience": ["experience", "internship", "work history"],
        "Projects": ["projects", "project experience"],
        "Certifications": ["certifications", "certificates"],
    }

    section_results = {
        "Contact Information": "Present" if email_found or phone_found else "Missing"
    }

    for section, keywords in section_keywords.items():
        found = any(
            re.search(r"\b" + re.escape(keyword) + r"\b", text_lower)
            for keyword in keywords
        )
        section_results[section] = "Present" if found else "Missing"

    # 3. Extract technical skills
    detected_skills = extract_skills(text_lower)

    # 4. Calculate standalone ATS/completeness score out of 100
    section_weights = {
        "Contact Information": 15,
        "Skills": 20,
        "Education": 15,
        "Experience": 20,
        "Projects": 20,
        "Certifications": 10,
    }

    resume_score = sum(
        section_weights[section]
        for section, status in section_results.items()
        if status == "Present"
    )

    missing_sections = [
        section for section, status in section_results.items()
        if status == "Missing"
    ]

    # 5. Generate base suggestions
    suggestions = []
    for section in missing_sections:
        suggestions.append(f"Consider adding a {section} section.")
    if not email_found:
        suggestions.append("Add a valid email address to your contact information.")
    if not phone_found:
        suggestions.append("Add a valid 10-digit phone number.")
    if len(detected_skills) < 5:
        suggestions.append("Add more relevant technical skills to your resume.")

    response = {
        "message": "Resume analysis completed successfully",
        "fileName": filename,
        "resumeScore": resume_score,
        "totalSections": len(section_results),
        "sections": section_results,
        "detectedSkills": detected_skills,
        "totalSkillsDetected": len(detected_skills),
        "emailDetected": email_found,
        "phoneDetected": phone_found,
        "missingSections": missing_sections,
        "suggestions": suggestions,
        "jobDescriptionProvided": False,
    }

    # 6. Job Description Matching (if provided)
    jd_clean = (job_description or "").strip()
    matched_skills = []
    missing_skills = []
    jd_headings = []
    if jd_clean:
        jd_lower = jd_clean.lower()
        jd_skills = extract_skills(jd_lower)
        jd_headings = extract_jd_headings(jd_clean)
        resume_skill_set = set(detected_skills)

        matched_skills = [s for s in jd_skills if s in resume_skill_set]
        missing_skills = [s for s in jd_skills if s not in resume_skill_set]

        raw_similarity = compute_cosine_similarity(text_lower, jd_lower)
        # Rescale cosine similarity so realistic resume/JD pairs land in a meaningful 0-100 range
        keyword_match_score = round(min(100.0, raw_similarity * 160.0))

        if jd_skills:
            skill_match_score = round((len(matched_skills) / len(jd_skills)) * 100)
            match_score = round(
                0.55 * skill_match_score
                + 0.25 * keyword_match_score
                + 0.20 * resume_score
            )
        else:
            skill_match_score = None
            match_score = round(0.70 * keyword_match_score + 0.30 * resume_score)

        match_score = max(0, min(100, match_score))

        if match_score >= 75:
            match_verdict = "Strong Match"
        elif match_score >= 55:
            match_verdict = "Good Match"
        elif match_score >= 35:
            match_verdict = "Moderate Match"
        else:
            match_verdict = "Low Match"

        if missing_skills:
            top_missing = ", ".join(missing_skills[:6])
            suggestions.insert(
                0,
                f"To improve your match for this job, add experience or projects demonstrating: {top_missing}.",
            )
        elif jd_skills:
            suggestions.insert(
                0,
                "All technical skills from the job description were found in your resume!",
            )

        if keyword_match_score < 45:
            suggestions.insert(
                1 if len(suggestions) > 0 else 0,
                "Mirror more key phrases and responsibilities from the job description in your summary and experience.",
            )

        response.update({
            "message": "Resume analyzed and matched against job description successfully",
            "jobDescriptionProvided": True,
            "matchScore": match_score,
            "matchVerdict": match_verdict,
            "skillMatchScore": skill_match_score,
            "keywordMatchScore": keyword_match_score,
            "jobSkills": jd_skills,
            "matchedSkills": matched_skills,
            "missingSkills": missing_skills,
            "jdHeadings": jd_headings,
        })

    # 7. Generate tailored 1-on-1 interview questions grouped by JD/resume headings
    interview_groups = generate_interview_questions(
        detected_skills=detected_skills,
        matched_skills=matched_skills,
        missing_skills=missing_skills,
        jd_headings=jd_headings,
        section_results=section_results,
    )
    response["interviewQuestions"] = interview_groups
    response["totalInterviewQuestions"] = sum(
        len(group["questions"]) for group in interview_groups
    )

    if not suggestions:
        suggestions.append(
            "Good work! Continue improving your resume with measurable achievements."
        )
    response["suggestions"] = suggestions

    return response


class CoachRequest(BaseModel):
    question: str
    detectedSkills: list[str] = []
    matchedSkills: list[str] = []
    missingSkills: list[str] = []
    missingSections: list[str] = []
    resumeScore: int = 0
    matchScore: int | None = None
    jobRole: str = ""


@app.post("/api/v1/coach/chat")
def career_coach_chat(req: CoachRequest):
    q = (req.question or "").strip().lower()
    skills = req.detectedSkills
    matched = req.matchedSkills
    missing = req.missingSkills
    missing_sections = req.missingSections
    score = req.resumeScore
    match_score = req.matchScore
    role = req.jobRole.strip() or "your target role"

    if not q:
        raise HTTPException(status_code=400, detail="Please enter a question.")

    tips: list[str] = []

    if any(k in q for k in ["study", "plan", "roadmap", "learn", "2-week", "two week", "week"]):
        target = missing[:4] if missing else (skills[:3] if skills else ["core fundamentals", "projects", "SQL/APIs"])
        tips.append(f"Week 1 — Foundations for {role}: Focus on {', '.join(t.title() for t in target[:2])}. Spend 60–90 minutes daily building small hands-on snippets instead of only watching videos.")
        if len(target) > 2:
            tips.append(f"Week 2 — Practical Application: Build one mini-project combining {', '.join(t.title() for t in target[2:4])} with your existing strengths ({', '.join(s.title() for s in skills[:3]) or 'core stack'}).")
        else:
            tips.append("Week 2 — Project & Mock Practice: Add a working mini-project to GitHub, deploy it, and write 2–3 measurable resume bullets about it.")
        tips.append("Final 2 Days: Update your resume keywords and practice explaining your architecture choices out loud in 2-minute answers.")
        headline = f"Personalized 2-Week Plan for {role}"

    elif any(k in q for k in ["score", "improve", "ats", "match", "missing", "gap"]):
        if missing:
            tips.append(f"Highest-impact gap: Add genuine experience or projects using {', '.join(s.title() for s in missing[:5])}. These directly raise your Skill Match (55% of your JD score).")
        if missing_sections:
            tips.append(f"ATS completeness ({score}/100): Add these missing sections: {', '.join(missing_sections)}.")
        if match_score is not None and match_score < 70:
            tips.append("Mirror exact role phrases from the job description in your summary and top 3 project bullets (without keyword stuffing).")
        if not tips:
            tips.append(f"Your resume looks strong ({score}/100). Quantify your bullet points with metrics (e.g., latency cut by 30%, 500+ users, 95% test coverage) to push it higher.")
        headline = "How to Boost Your Score"

    elif any(k in q for k in ["project", "build", "portfolio", "github"]):
        combo = (missing[:2] + skills[:2])[:4]
        if combo:
            tips.append(f"Build a focused portfolio project that combines {', '.join(s.title() for s in combo)} — it proves you can bridge both your strengths and the job's missing requirements.")
        else:
            tips.append(f"Build an end-to-end {role} project with authentication, a real database, clean REST APIs, and automated tests.")
        tips.append("Include in your README: architecture diagram, live demo link/screenshots, challenges solved, and setup steps in 3 commands.")
        tips.append("Use a 3-part resume bullet: Action verb + Tech stack + Measurable result.")
        headline = "Portfolio & Project Ideas"

    elif any(k in q for k in ["interview", "question", "prepare", "mock", "hr"]):
        if matched:
            tips.append(f"Expect deep-dive questions on your matched strengths: {', '.join(s.title() for s in matched[:4])}. Prepare one real bug/decision story for each.")
        if missing:
            tips.append(f"Be ready for gap questions on: {', '.join(s.title() for s in missing[:3])}. Say honestly what you haven't used yet, connect it to a similar tool you know, and explain how you'd ramp up.")
        tips.append("Structure project answers with STAR: Situation → Task → Action → Result (keep answers under 2 minutes).")
        headline = f"Interview Prep Strategy for {role}"

    elif any(k in q for k in ["summary", "headline", "about", "rewrite", "bio", "linkedin"]):
        top_skills = ", ".join(s.title() for s in (matched or skills)[:5]) or "full-stack development"
        headline = "Tailored Resume Summary Draft"
        tips.append(
            f"Draft summary: \"Results-driven {role} candidate skilled in {top_skills}. "
            f"Experienced in building reliable, scalable applications with a focus on clean architecture and measurable impact. "
            f"Eager to contribute fast learning and strong problem-solving skills to a collaborative engineering team.\""
        )
        if missing:
            tips.append(f"Once you build a small project with {', '.join(s.title() for s in missing[:2])}, add it to this summary to tighten the JD match.")

    else:
        headline = "CareerPilot Coach Advice"
        if skills:
            tips.append(f"Based on your profile ({', '.join(s.title() for s in skills[:5])}), highlight concrete outcomes for your top 2 projects first.")
        if missing:
            tips.append(f"For {role}, closing the gap on {', '.join(s.title() for s in missing[:4])} will have the biggest impact on both ATS and recruiter screening.")
        if not skills and not missing:
            tips.append("Upload a resume (and optionally paste a Job Description) so I can give you hyper-specific advice tied to your real skills and gaps.")
        tips.append("Try asking for: a 2-week study plan, how to improve your match score, project ideas, interview prep, or a resume summary rewrite.")

    return {
        "headline": headline,
        "reply": "\n\n".join(f"• {t}" for t in tips),
        "tips": tips,
    }
