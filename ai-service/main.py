import hmac
import math
import os
import re
from collections import Counter
from io import BytesIO

from docx import Document
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from pydantic import BaseModel, Field
from pypdf import PdfReader

app = FastAPI(
    title="CareerPilot AI Service",
    description="Resume analysis, JD matching, and rule-based coaching microservice (internal API)",
    version="3.1.0",
)

AI_SERVICE_API_KEY_HEADER = "x-ai-service-key"


def verify_api_key(x_ai_service_key: str | None = Header(default=None)):
    expected = os.getenv("AI_SERVICE_API_KEY", "").strip()
    if not expected:
        raise HTTPException(
            status_code=503,
            detail="AI service is not configured. Please contact the administrator.",
        )
    if not x_ai_service_key or not hmac.compare_digest(x_ai_service_key, expected):
        raise HTTPException(
            status_code=401,
            detail="Unauthorized request to AI service.",
        )


# Unambiguous technical skills (safe with boundary checks)
TECHNICAL_SKILLS = [
    "python", "java", "javascript", "typescript", "c++", "c#", "golang",
    "rust", "php", "ruby", "kotlin", "html", "css", "tailwind", "bootstrap",
    "react", "next.js", "angular", "vue", "node.js", "spring boot",
    "hibernate", "jpa", "fastapi", "django", "flask", "rest api", "graphql",
    "microservices", "sql", "mysql", "postgresql", "mongodb", "redis",
    "oracle", "sqlite", "machine learning", "deep learning",
    "artificial intelligence", "nlp", "natural language processing",
    "tensorflow", "pytorch", "scikit-learn", "pandas", "numpy",
    "data analysis", "data science", "git", "github", "docker", "kubernetes",
    "ci/cd", "jenkins", "linux", "aws", "azure", "gcp", "google cloud",
    "firebase", "power bi", "tableau", "agile", "scrum", "jira",
    "junit", "pytest", "selenium", "postman",
]

# Skill aliases mapped to their canonical name
SKILL_ALIASES = {
    "js": "javascript",
    "ecmascript": "javascript",
    "es6": "javascript",
    "ts": "typescript",
    "postgres": "postgresql",
    "psql": "postgresql",
    "sklearn": "scikit-learn",
    "scikit learn": "scikit-learn",
    "k8s": "kubernetes",
    "reactjs": "react",
    "react.js": "react",
    "nextjs": "next.js",
    "vuejs": "vue",
    "vue.js": "vue",
    "angularjs": "angular",
    "angular.js": "angular",
    "nodejs": "node.js",
    "node js": "node.js",
    "expressjs": "express",
    "express.js": "express",
    "springboot": "spring boot",
    "spring-boot": "spring boot",
    "golang": "go",
    "go language": "go",
    "go lang": "go",
    "mongo": "mongodb",
    "cicd": "ci/cd",
    "ci / cd": "ci/cd",
    "rest apis": "rest api",
    "restful api": "rest api",
    "restful apis": "rest api",
    "google cloud platform": "gcp",
    "amazon web services": "aws",
    "microsoft azure": "azure",
    "ms excel": "excel",
    "microsoft excel": "excel",
    "powerbi": "power bi",
    "html5": "html",
    "css3": "css",
    "tailwindcss": "tailwind",
    "tailwind css": "tailwind",
    "r programming": "r",
    "r language": "r",
    "rstudio": "r",
    "r studio": "r",
    "spring framework": "spring",
    "spring security": "spring",
    "spring mvc": "spring",
    "spring data": "spring",
    "swiftui": "swift",
}

# Skills that collide with common English words.
# They are matched ONLY via explicit aliases above or in clear technical list context.
AMBIGUOUS_LIST_SKILLS = {
    "go": r"\bGo\b",
    "r": r"(?<!&)\bR\b(?!\s*&)",
    "express": r"\bExpress\b",
    "excel": r"\bExcel\b",
    "spring": r"\bSpring\b",
    "swift": r"\bSwift\b",
}

# Pattern that indicates a token appears inside a delimited list (e.g., "Python, Go, SQL" or "Skills: R / SQL")
TECH_LIST_NEIGHBOR = r"(?:[,/|•;]|\band\b)"

SECTION_HEADINGS = {
    "Skills": {
        "skills", "technical skills", "core competencies", "key skills",
        "skill set", "skills & tools", "tools & technologies", "technologies",
        "technical stack", "tech stack", "programming languages",
    },
    "Education": {
        "education", "academic background", "academic qualifications",
        "educational qualifications", "qualification", "qualifications",
        "education & training", "academics",
    },
    "Experience": {
        "experience", "work experience", "professional experience",
        "employment history", "work history", "internship", "internships",
        "relevant experience", "industry experience",
    },
    "Projects": {
        "projects", "project experience", "academic projects",
        "personal projects", "key projects", "selected projects",
        "technical projects",
    },
    "Certifications": {
        "certifications", "certificates", "licenses & certifications",
        "certifications & courses", "awards & certifications",
        "certifications & training", "professional certifications",
    },
}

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


def _has_exact_token(text: str, term: str, flags: int = re.IGNORECASE) -> bool:
    """Match a skill term with strict boundaries so 'java' never matches 'javascript'."""
    pattern = r"(?<![A-Za-z0-9_.+-])" + re.escape(term) + r"(?![A-Za-z0-9_+#-])"
    return bool(re.search(pattern, text, flags))


def _matches_ambiguous_skill(original_text: str, canonical: str, token_regex: str) -> bool:
    """Match ambiguous capitalized words only inside a skills/list-style context."""
    # Never match phrases like "R&D", "R & D", "excel at", "express ideas", "go to"
    for match in re.finditer(token_regex, original_text):
        start, end = match.start(), match.end()
        before = original_text[max(0, start - 20):start]
        after = original_text[end:min(len(original_text), end + 20)]

        # Reject R&D / R & D
        if canonical == "r" and re.match(r"\s*&\s*D\b", after, re.IGNORECASE):
            continue
        # Reject lowercase prose verbs/words explicitly (regex already requires capital letter)
        # Reject sentence-starting prose like "Go to...", "Excel at...", "Express ideas..."
        if re.match(r"\s+(to|at|in|on|for|with|by|the|a|an|my|our|your|ideas|interest|myself|yourself|above|beyond|semester|season)\b", after, re.IGNORECASE):
            continue
        # Accept when delimited by list punctuation or a skills header
        has_before_delim = bool(re.search(r"(?:[,/|•;:]|\bSkills\s*:|\bTools\s*:|\bLanguages\s*:)\s*$", before, re.IGNORECASE))
        has_after_delim = bool(re.match(r"^\s*(?:[,/|•;]|\n|$)", after))
        if has_before_delim or (has_after_delim and re.search(r"\S", before)):
            return True
    return False


def extract_skills(text: str) -> list[str]:
    """Extract canonical technical skills accurately without common-word false positives."""
    found: set[str] = set()
    text_lower = text.lower()

    # 1. Explicit unambiguous skills
    for skill in TECHNICAL_SKILLS:
        if _has_exact_token(text_lower, skill):
            # Guard: 'java' pattern already rejects 'javascript' and 'java-' / 'java_';
            # double-check standalone word boundary.
            found.add(skill)

    # 2. Explicit unambiguous aliases (JS, Postgres, sklearn, golang, ms excel, etc.)
    for alias, canonical in SKILL_ALIASES.items():
        if _has_exact_token(text_lower, alias):
            found.add(canonical)

    # 3. Ambiguous skills only when capitalized in a list/technical context
    for canonical, token_regex in AMBIGUOUS_LIST_SKILLS.items():
        if canonical in found:
            continue
        if _matches_ambiguous_skill(text, canonical, token_regex):
            found.add(canonical)

    return sorted(found)


def _normalize_heading_line(raw_line: str) -> str:
    cleaned = raw_line.strip()
    cleaned = re.sub(r"^[•*\-–—#=_\s]+", "", cleaned)
    cleaned = re.sub(r"[:•*\-–—#=_\s]+$", "", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned.strip()


def detect_sections(resume_text: str, email_found: bool, phone_found: bool) -> dict[str, str]:
    """Detect resume sections ONLY when they appear as standalone heading lines."""
    detected: dict[str, str] = {
        "Contact Information": "Present" if (email_found or phone_found) else "Missing",
        "Skills": "Missing",
        "Education": "Missing",
        "Experience": "Missing",
        "Projects": "Missing",
        "Certifications": "Missing",
    }

    prose_reject = re.compile(
        r"\b(i|we|my|our|have|had|has|no|not|without|never|lack|lacking|seeking|looking|strong|good)\b",
        re.IGNORECASE,
    )

    for raw_line in resume_text.splitlines():
        stripped = raw_line.strip()
        if not stripped:
            continue
        # Reject full sentences ending in punctuation
        if stripped[-1] in ".!?;":
            continue

        heading = _normalize_heading_line(stripped)
        if not heading or len(heading) > 45:
            continue
        words = heading.split()
        if len(words) > 5:
            continue
        if prose_reject.search(heading):
            continue

        heading_lower = heading.lower()
        # Allow short combined headings like "Skills & Certifications"
        candidates = [heading_lower]
        if any(sep in heading_lower for sep in ("&", "/", "|")):
            candidates.extend(
                part.strip() for part in re.split(r"[&/|]", heading_lower) if part.strip()
            )

        # Also handle "Skills: Python, Java" inline header prefix
        if ":" in stripped:
            prefix = _normalize_heading_line(stripped.split(":", 1)[0]).lower()
            if prefix and len(prefix.split()) <= 3:
                candidates.append(prefix)

        for section, valid_names in SECTION_HEADINGS.items():
            if any(cand in valid_names for cand in candidates):
                detected[section] = "Present"

    return detected


def detect_phone(resume_text: str) -> bool:
    """Detect common Indian and international phone number formats (with spaces/dashes/parens)."""
    # Match candidate phone strings containing optional +, digits, spaces, hyphens, dots, parentheses
    candidate_pattern = re.compile(
        r"(?<![A-Za-z0-9])(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,5}\)[\s.-]?)?(?:\d[\s.-]?){6,14}\d(?![A-Za-z0-9])"
    )
    year_range = re.compile(r"^(?:19|20)\d{2}[\s.-]+(?:19|20)\d{2}$")

    for match in candidate_pattern.finditer(resume_text):
        raw = match.group(0).strip()
        if year_range.match(raw):
            continue
        digits = re.sub(r"\D", "", raw)
        # Valid phone numbers are typically 10 to 15 digits
        if 10 <= len(digits) <= 15:
            # Exclude strings made of a single repeated digit (e.g., 0000000000)
            if len(set(digits)) > 2:
                return True
    return False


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
    "javascript": "Explain the event loop, promises, and async/await in JavaScript.",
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
    "go": "Explain goroutines, channels, and how Go handles concurrency.",
    "r": "How do you handle missing values and vectorize operations in R?",
    "express": "How does middleware ordering and error handling work in Express.js?",
    "excel": "How do you combine lookup functions and PivotTables to analyze a large dataset in Excel?",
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
        "message": "CareerPilot AI Service",
        "status": "running",
        "version": "3.1.0",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "CareerPilot AI",
    }


async def extract_text(file: UploadFile):
    filename = file.filename or ""
    if "." not in filename:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are supported",
        )
    extension = filename.lower().rsplit(".", 1)[-1]

    if extension not in ["pdf", "docx"]:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are supported",
        )

    file_bytes = await file.read()

    if len(file_bytes) == 0:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty",
        )

    if len(file_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="File size must not exceed 10 MB",
        )

    try:
        if extension == "pdf":
            if not file_bytes.startswith(b"%PDF"):
                raise HTTPException(
                    status_code=400,
                    detail="File content does not appear to be a valid PDF",
                )
            pdf = PdfReader(BytesIO(file_bytes))
            extracted_text = "\n".join(
                page.extract_text() or "" for page in pdf.pages
            )
        else:
            if not file_bytes.startswith(b"PK"):
                raise HTTPException(
                    status_code=400,
                    detail="File content does not appear to be a valid DOCX",
                )
            document = Document(BytesIO(file_bytes))
            parts = [p.text for p in document.paragraphs]
            for table in document.tables:
                for row in table.rows:
                    parts.append(" | ".join(cell.text.strip() for cell in row.cells if cell.text.strip()))
            extracted_text = "\n".join(parts)
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Unable to read the resume file. It may be corrupted or password-protected.",
        )

    if not extracted_text.strip():
        raise HTTPException(
            status_code=400,
            detail="No readable text found in the resume. Scanned image-only PDFs are not supported.",
        )

    return filename, extension, extracted_text


@app.post("/api/v1/resume/extract", dependencies=[Depends(verify_api_key)])
async def extract_resume(file: UploadFile = File(...)):
    filename, extension, extracted_text = await extract_text(file)

    return {
        "message": "Resume text extracted successfully",
        "fileName": filename,
        "fileType": extension.upper(),
        "characterCount": len(extracted_text),
        "extractedText": extracted_text,
    }


@app.post("/api/v1/resume/analyze", dependencies=[Depends(verify_api_key)])
async def analyze_resume(
    file: UploadFile = File(...),
    job_description: str = Form(""),
):
    if len(job_description or "") > 50000:
        raise HTTPException(
            status_code=400,
            detail="Job description is too long (maximum 50,000 characters).",
        )

    filename, extension, resume_text = await extract_text(file)
    text_lower = resume_text.lower()

    # 1. Detect contact information
    email_pattern = r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"
    email_found = bool(re.search(email_pattern, resume_text))
    phone_found = detect_phone(resume_text)

    # 2. Detect resume sections (headings only)
    section_results = detect_sections(resume_text, email_found, phone_found)

    # 3. Extract technical skills accurately (using original case for ambiguous words)
    detected_skills = extract_skills(resume_text)

    # 4. Calculate standalone completeness score out of 100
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
        suggestions.append(f"Consider adding a {section} section heading.")
    if not email_found:
        suggestions.append("Add a valid email address to your contact information.")
    if not phone_found:
        suggestions.append("Add a valid phone number.")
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
        "scoreNote": "This score is a helpful guide based on detected sections, skills, and keyword overlap—not an employer's actual ATS score.",
    }

    # 6. Job Description Matching (if provided)
    jd_clean = (job_description or "").strip()
    matched_skills = []
    missing_skills = []
    jd_headings = []
    if jd_clean:
        jd_lower = jd_clean.lower()
        jd_skills = extract_skills(jd_clean)
        jd_headings = extract_jd_headings(jd_clean)
        resume_skill_set = set(detected_skills)

        matched_skills = [s for s in jd_skills if s in resume_skill_set]
        missing_skills = [s for s in jd_skills if s not in resume_skill_set]

        raw_similarity = compute_cosine_similarity(text_lower, jd_lower)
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
                f"To improve your match for this job, add genuine experience or projects demonstrating: {top_missing}.",
            )
        elif jd_skills:
            suggestions.insert(
                0,
                "All technical skills detected in the job description were found in your resume.",
            )

        if keyword_match_score < 45:
            suggestions.insert(
                1 if len(suggestions) > 0 else 0,
                "Mirror more key phrases and responsibilities from the job description in your summary and experience (only where accurate).",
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
            "Good work! Continue improving your resume with accurate, measurable outcomes where you have them."
        )
    response["suggestions"] = suggestions

    return response


class CoachRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)
    detectedSkills: list[str] = []
    matchedSkills: list[str] = []
    missingSkills: list[str] = []
    missingSections: list[str] = []
    resumeScore: int = 0
    matchScore: int | None = None
    jobRole: str = ""
    hasExperience: bool = False


@app.post("/api/v1/coach/chat", dependencies=[Depends(verify_api_key)])
def career_coach_chat(req: CoachRequest):
    q = (req.question or "").strip().lower()
    skills = req.detectedSkills
    matched = req.matchedSkills
    missing = req.missingSkills
    missing_sections = req.missingSections
    score = req.resumeScore
    match_score = req.matchScore
    role_raw = req.jobRole.strip()
    role_phrase = role_raw if role_raw else "your target role"

    if not q:
        raise HTTPException(status_code=400, detail="Please enter a question.")

    tips: list[str] = []

    if any(k in q for k in ["study", "plan", "roadmap", "learn", "2-week", "two week", "week"]):
        target = missing[:4] if missing else (skills[:3] if skills else ["core fundamentals", "projects", "SQL/APIs"])
        tips.append(f"Week 1 — Foundations for {role_phrase}: Focus on {', '.join(t.title() for t in target[:2])}. Spend 60–90 minutes daily building small hands-on snippets instead of only watching videos.")
        if len(target) > 2:
            tips.append(f"Week 2 — Practical Application: Build one mini-project combining {', '.join(t.title() for t in target[2:4])} with your existing strengths ({', '.join(s.title() for s in skills[:3]) or 'core stack'}).")
        else:
            tips.append("Week 2 — Project & Mock Practice: Add a working mini-project to GitHub, deploy it, and write 2–3 accurate resume bullets about what you built.")
        tips.append("Final 2 Days: Update your resume keywords and practice explaining your architecture choices out loud in 2-minute answers.")
        headline = f"Basic 2-Week Plan for {role_phrase}"

    elif any(k in q for k in ["score", "improve", "ats", "match", "missing", "gap"]):
        if missing:
            tips.append(f"Highest-impact gap: Only add skills you have actually used. Consider building a small project with {', '.join(s.title() for s in missing[:5])} so you can list them honestly.")
        if missing_sections:
            tips.append(f"Completeness ({score}/100): Add these missing section headings if applicable: {', '.join(missing_sections)}.")
        if match_score is not None and match_score < 70:
            tips.append("Mirror relevant phrases from the job description in your summary and top 3 project bullets where they accurately describe your work.")
        if not tips:
            tips.append(f"Your resume looks well-structured ({score}/100). Where true, add concrete outcomes (for example: time saved, users served, or test coverage).")
        headline = "How to Boost Your Score"

    elif any(k in q for k in ["project", "build", "portfolio", "github"]):
        combo = (missing[:2] + skills[:2])[:4]
        if combo:
            tips.append(f"Build a focused portfolio project that combines {', '.join(s.title() for s in combo)} — it demonstrates both your current strengths and the skills requested by the job.")
        else:
            tips.append(f"Build an end-to-end {role_phrase} project with authentication, a real database, clean REST APIs, and automated tests.")
        tips.append("Include in your README: architecture diagram, live demo link or screenshots, challenges solved, and setup steps.")
        tips.append("Use a 3-part resume bullet: Action verb + Tech stack + Honest result (leave a placeholder if you have not measured it yet).")
        headline = "Portfolio & Project Ideas"

    elif any(k in q for k in ["interview", "question", "prepare", "mock", "hr"]):
        if matched:
            tips.append(f"Expect deep-dive questions on your matched skills: {', '.join(s.title() for s in matched[:4])}. Prepare one real bug or design decision story for each.")
        if missing:
            tips.append(f"Be ready for gap questions on: {', '.join(s.title() for s in missing[:3])}. Be honest about what you have not used yet, connect it to a similar tool you know, and explain how you would learn it.")
        tips.append("Structure project answers with STAR: Situation → Task → Action → Result (keep answers under 2 minutes).")
        headline = f"Interview Prep Strategy for {role_phrase}"

    elif any(k in q for k in ["summary", "headline", "about", "rewrite", "bio", "linkedin"]):
        top_skills = ", ".join(s.title() for s in (matched or skills)[:5])
        headline = "Draft Resume Summary (Edit Before Using)"
        subject = f"{role_raw} candidate" if role_raw else "Candidate"
        if top_skills:
            if req.hasExperience:
                draft = (
                    f"Draft summary: \"{subject} with listed experience and skills in {top_skills}. "
                    f"Focus on [add your main domain or project focus]. "
                    f"Looking to contribute to [add target team/role] with [add a real result or strength].\""
                )
            else:
                draft = (
                    f"Draft summary: \"{subject} building skills in {top_skills}. "
                    f"Working on hands-on projects involving [add project topic or goal]. "
                    f"Eager to learn and contribute to a collaborative engineering team.\""
                )
        else:
            draft = (
                f"Draft summary: \"{subject} focused on [add your primary area or role]. "
                f"Upload your resume first so this draft can reference only the skills actually listed on it.\""
            )
        tips.append(draft)
        tips.append("Replace every [bracketed] placeholder with true details from your own resume. Never claim experience or numbers you cannot back up in an interview.")
        if missing:
            tips.append(f"If you gain hands-on experience with {', '.join(s.title() for s in missing[:2])}, add them honestly to your summary.")

    else:
        headline = "Basic Advice"
        if skills:
            tips.append(f"Based on your detected skills ({', '.join(s.title() for s in skills[:5])}), highlight concrete work from your top 2 projects first.")
        if missing:
            tips.append(f"For {role_phrase}, learning {', '.join(s.title() for s in missing[:4])} would help close the gap with the job description.")
        if not skills and not missing:
            tips.append("Upload a resume (and optionally paste a Job Description) so I can give advice tied to your actual skills and gaps.")
        tips.append("Try asking for: a 2-week study plan, how to improve your match score, project ideas, interview prep, or a resume summary draft.")

    return {
        "headline": headline,
        "reply": "\n\n".join(f"• {t}" for t in tips),
        "tips": tips,
        "source": "basic",
    }
