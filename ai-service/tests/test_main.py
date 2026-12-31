from io import BytesIO

import pytest
from docx import Document
from fastapi.testclient import TestClient

import main

TEST_API_KEY = "test-shared-secret"
HEADERS = {"X-AI-Service-Key": TEST_API_KEY}


@pytest.fixture(autouse=True)
def set_api_key(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_API_KEY", TEST_API_KEY)


@pytest.fixture
def client():
    return TestClient(main.app)


def make_docx_bytes(lines: list[str]) -> bytes:
    doc = Document()
    for line in lines:
        doc.add_paragraph(line)
    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()


# --- Skill detection ---

def test_ordinary_words_do_not_match_as_skills():
    text = (
        "We go above and beyond in our R&D department to express ideas clearly "
        "and excel at teamwork during the spring semester."
    )
    assert main.extract_skills(text) == []


def test_java_does_not_match_javascript():
    skills = main.extract_skills("Technical Skills: JavaScript, React, TypeScript")
    assert "javascript" in skills
    assert "java" not in skills


def test_aliases_map_to_canonical_names():
    skills = main.extract_skills(
        "Skills: JS, TS, Postgres, sklearn, k8s, golang, MS Excel, ReactJS, NodeJS"
    )
    for expected in [
        "javascript",
        "typescript",
        "postgresql",
        "scikit-learn",
        "kubernetes",
        "go",
        "excel",
        "react",
        "node.js",
    ]:
        assert expected in skills


def test_ambiguous_skills_match_in_list_context():
    skills = main.extract_skills("Technical Skills: Python, Go, R, Express, SQL")
    for expected in ["python", "go", "r", "express", "sql"]:
        assert expected in skills


# --- Section detection ---

def test_section_detection_ignores_prose_negation():
    resume_text = (
        "I have no experience and no projects.\n"
        "Technical Skills\n"
        "Python, SQL\n"
        "Education\n"
        "B.Tech Computer Science\n"
    )
    sections = main.detect_sections(resume_text, email_found=True, phone_found=False)
    assert sections["Contact Information"] == "Present"
    assert sections["Skills"] == "Present"
    assert sections["Education"] == "Present"
    assert sections["Experience"] == "Missing"
    assert sections["Projects"] == "Missing"
    assert sections["Certifications"] == "Missing"


def test_section_detection_finds_all_real_headings():
    resume_text = (
        "Skills\nPython\n"
        "Education\nB.Tech\n"
        "Work Experience\nIntern\n"
        "Projects\nTracker App\n"
        "Certifications\nAWS Cloud Practitioner\n"
    )
    sections = main.detect_sections(resume_text, email_found=True, phone_found=True)
    assert all(status == "Present" for status in sections.values())


# --- Phone detection ---

@pytest.mark.parametrize(
    "sample",
    [
        "+91 98765 43210",
        "+91-9876543210",
        "98765 43210",
        "09876543210",
        "+1 (555) 234-5678",
        "+1 555 234 5678",
        "+44 7700 900077",
    ],
)
def test_phone_detection_accepts_indian_and_international_formats(sample):
    assert main.detect_phone(f"Contact: {sample}") is True


def test_phone_detection_rejects_year_ranges_and_short_numbers():
    assert main.detect_phone("Education: 2020-2024") is False
    assert main.detect_phone("Batch code 12345") is False
    assert main.detect_phone("Dummy 0000000000") is False


# --- Summary honesty ---

def test_summary_never_claims_unverified_experience_or_blank_role(client):
    resp = client.post(
        "/api/v1/coach/chat",
        headers=HEADERS,
        json={
            "question": "Rewrite my resume summary",
            "detectedSkills": ["python", "sql"],
            "jobRole": "",
            "hasExperience": False,
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    reply_lower = body["reply"].lower()
    assert "your target role candidate" not in reply_lower
    assert "experienced in building" not in reply_lower
    assert "measurable impact" not in reply_lower
    assert body["source"] == "basic"


# --- Shared secret authentication & CORS ---

def test_health_is_public(client):
    assert client.get("/health").status_code == 200


def test_api_routes_reject_missing_or_wrong_api_key(client):
    assert client.post("/api/v1/coach/chat", json={"question": "hi"}).status_code == 401
    assert (
        client.post(
            "/api/v1/coach/chat",
            headers={"X-AI-Service-Key": "wrong-key"},
            json={"question": "hi"},
        ).status_code
        == 401
    )


def test_analyze_returns_503_when_api_key_not_configured(client, monkeypatch):
    monkeypatch.delenv("AI_SERVICE_API_KEY", raising=False)
    resp = client.post("/api/v1/coach/chat", headers=HEADERS, json={"question": "hi"})
    assert resp.status_code == 503


# --- File validation & analysis ---

def test_analyze_rejects_empty_and_damaged_files(client):
    empty = client.post(
        "/api/v1/resume/analyze",
        headers=HEADERS,
        files={"file": ("empty.pdf", b"", "application/pdf")},
    )
    assert empty.status_code == 400

    bad_pdf = client.post(
        "/api/v1/resume/analyze",
        headers=HEADERS,
        files={"file": ("bad.pdf", b"not-a-pdf", "application/pdf")},
    )
    assert bad_pdf.status_code == 400

    corrupt_pdf = client.post(
        "/api/v1/resume/analyze",
        headers=HEADERS,
        files={"file": ("corrupt.pdf", b"%PDF-1.4 corrupted-body", "application/pdf")},
    )
    assert corrupt_pdf.status_code == 400

    bad_ext = client.post(
        "/api/v1/resume/analyze",
        headers=HEADERS,
        files={"file": ("notes.txt", b"hello", "text/plain")},
    )
    assert bad_ext.status_code == 400


def test_analyze_valid_docx_with_jd_match(client):
    docx_bytes = make_docx_bytes([
        "Alex Rivera",
        "alex@example.com | +91 98765 43210",
        "Technical Skills",
        "Java, Spring Boot, Postgres, React",
        "Education",
        "B.Tech Computer Science",
        "Projects",
        "Built a REST API task manager with Spring Boot and React.",
    ])
    resp = client.post(
        "/api/v1/resume/analyze",
        headers=HEADERS,
        files={
            "file": (
                "sample.docx",
                docx_bytes,
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
        data={
            "job_description": "Required Skills:\nJava, Spring Boot, PostgreSQL, Docker"
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["emailDetected"] is True
    assert data["phoneDetected"] is True
    assert data["sections"]["Experience"] == "Missing"
    assert data["sections"]["Projects"] == "Present"
    assert "postgresql" in data["matchedSkills"]
    assert "docker" in data["missingSkills"]
    assert data["jobDescriptionProvided"] is True
    assert 0 <= data["matchScore"] <= 100
    assert data["totalInterviewQuestions"] > 0
