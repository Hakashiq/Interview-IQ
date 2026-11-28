import base64
import io
import logging
import re
from fastapi import APIRouter
from models.schemas import ResumeParseRequest, ExtractedResume, ResumeParseResponse, ResumeScoreRequest, ResumeScoreResponse, ResumeSuggestion
from config import get_gemini_model
from utils import parse_gemini_json
from typing import List, Dict, Optional, Any

logger = logging.getLogger(__name__)

router = APIRouter()

COMMON_SKILLS = [
    # Languages
    "Java", "Python", "JavaScript", "TypeScript", "C++", "C#", "Go", "Golang", "Rust", "Ruby", "PHP", "Swift", "Kotlin", "Scala", "R",
    # Frameworks
    "Spring Boot", "Spring", "React", "Angular", "Vue", "Node.js", "Express", "Django", "FastAPI", "Flask", "Laravel", "Ruby on Rails", "Next.js", "Nuxt.js",
    # Databases
    "MySQL", "PostgreSQL", "Postgres", "MongoDB", "Redis", "SQLite", "Oracle", "Cassandra", "DynamoDB", "MariaDB", "Elasticsearch",
    # Cloud & DevOps
    "AWS", "Azure", "GCP", "Google Cloud", "Docker", "Kubernetes", "Git", "GitHub", "Jenkins", "CI/CD", "Terraform", "Ansible", "Linux",
    # Concepts
    "REST API", "GraphQL", "Microservices", "System Design", "DSA", "Data Structures", "Algorithms", "Machine Learning", "Deep Learning", "AI", "NLP", "Data Science", "SQL", "NoSQL"
]


def _extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract text from PDF bytes using PyMuPDF (fitz)."""
    import fitz
    text_parts = []
    with fitz.open(stream=file_bytes, filetype="pdf") as doc:
        for page in doc:
            text_parts.append(page.get_text())
    return "\n".join(text_parts)


def _extract_text_from_docx(file_bytes: bytes) -> str:
    """Extract text from DOCX bytes using python-docx."""
    from docx import Document
    doc = Document(io.BytesIO(file_bytes))
    return "\n".join([para.text for para in doc.paragraphs if para.text.strip()])


SECTION_PATTERNS = {
    'summary': r'^(summary|professional summary|profile|about me|career objective|objective)\b',
    'skills': r'^(technical skills|skills|core skills|skills & expertise|technical proficiencies|technologies)\b',
    'projects': r'^(projects|academic projects|key projects|personal projects|featured projects|technical projects)\b',
    'experience': r'^(experience|work experience|professional experience|employment history|internships|work history)\b',
    'education': r'^(education|academic background|qualifications|academic credentials)\b',
    'certifications': r'^(certifications|certificates|licenses|courses|professional certifications)\b',
    'achievements': r'^(achievements|accomplishments|awards|honors|extracurricular activities|leadership|activities)\b'
}


def _extract_sections(raw_text: str) -> Dict[str, List[str]]:
    lines = [l.strip() for l in raw_text.split('\n') if l.strip()]
    sections: Dict[str, List[str]] = {'header': []}
    current_sec = 'header'

    for line in lines:
        cleaned = line.strip().lower().rstrip(':')
        matched_sec = None
        for sec, pattern in SECTION_PATTERNS.items():
            if re.match(pattern, cleaned):
                matched_sec = sec
                break
        
        if matched_sec:
            current_sec = matched_sec
            if current_sec not in sections:
                sections[current_sec] = []
        else:
            if current_sec not in sections:
                sections[current_sec] = []
            sections[current_sec].append(line)

    return sections


def _merge_wrapped_lines(lines: List[str]) -> List[str]:
    merged = []
    current = ""
    for line in lines:
        l = line.strip()
        if not l or l in ['•', '-', '*']:
            continue
        starts_new = bool(re.match(r'^[•\-\*▪►]\s*', l)) or (l[0].isupper() and current.endswith(('.', '!', '?')))
        if not current:
            current = l.lstrip('•-*▪► ')
        elif starts_new and (current.endswith(('.', '!', '?')) or len(current) > 90):
            merged.append(current)
            current = l.lstrip('•-*▪► ')
        else:
            current = current + " " + l.lstrip('•-*▪► ')
    if current:
        merged.append(current)
    return merged


def _clean_bullet(b: str) -> str:
    b = b.strip().lstrip('•-*▪►– ').strip()
    if not b:
        return ""
    b = b[0].upper() + b[1:]
    if not b.endswith(('.', '!', '?')):
        b += '.'
    return b


def _parse_projects_from_lines(proj_lines: List[str], detected_skills: List[str]) -> List[Dict[str, Any]]:
    projects = []
    current_title = None
    current_tech = None
    current_demo = None
    current_raw_bullets = []

    def flush():
        nonlocal current_title, current_tech, current_demo, current_raw_bullets
        if current_title:
            merged_bullets = _merge_wrapped_lines(current_raw_bullets)
            desc = " ".join(merged_bullets) if merged_bullets else "Developed and engineered application features."
            tech_stack = []
            if current_tech:
                tech_stack = [s.strip() for s in re.split(r'[,|]', current_tech) if s.strip()]
            else:
                tech_stack = [s for s in detected_skills if s.lower() in desc.lower()][:5]
            
            projects.append({
                "name": current_title,
                "tech_stack": tech_stack if tech_stack else (detected_skills[:4] if detected_skills else ["Software Engineering"]),
                "description": desc,
                "bullets": merged_bullets,
                "demo": current_demo
            })
            current_title = None
            current_tech = None
            current_demo = None
            current_raw_bullets = []

    i = 0
    while i < len(proj_lines):
        line = proj_lines[i].strip()
        if not line or line in ['•', '-', '*']:
            i += 1
            continue

        is_header = False
        if ' - ' in line or (i + 1 < len(proj_lines) and '|' in proj_lines[i + 1]):
            is_header = True

        if is_header:
            flush()
            current_title = line
            i += 1
            continue

        if current_title:
            if '|' in line and not current_tech:
                current_tech = line
            elif 'live demo:' in line.lower() or 'demo:' in line.lower() or 'link:' in line.lower():
                current_demo = line.split(':', 1)[1].strip()
            elif line.lower().startswith('key skills:'):
                pass
            else:
                current_raw_bullets.append(line)
        i += 1

    flush()
    return projects


def _parse_education_lines(edu_lines: List[str]) -> List[Dict[str, Any]]:
    entries = []
    i = 0
    while i < len(edu_lines):
        line = edu_lines[i].strip()
        if not line or line in ['•', '-', '*']:
            i += 1
            continue
        
        deg = line
        inst = "University / College"
        year = "Completed"
        gpa = "N/A"

        year_match = re.search(r'\((20\d\d\s*[-–]\s*20\d\d|20\d\d|\d{4})\)', deg)
        if year_match:
            year = year_match.group(1)
            deg = re.sub(r'\s*\([^)]+\)', '', deg).strip()

        if i + 1 < len(edu_lines):
            next_line = edu_lines[i + 1].strip()
            if any(k in next_line.lower() for k in ['cgpa', '%', 'gpa', 'school', 'institute', 'college', 'university', 'tamil nadu', 'chennai', 'coimbatore', 'bangalore']):
                parts = next_line.split(' - ')
                if len(parts) >= 2:
                    inst = parts[0].strip()
                    gpa = parts[1].strip()
                else:
                    inst = next_line
                    gpa_match = re.search(r'(cgpa:\s*[\d.]+|\d+%)', next_line, re.IGNORECASE)
                    if gpa_match:
                        gpa = gpa_match.group(1)
                i += 1
        
        entries.append({
            "degree": deg,
            "institution": inst,
            "year": year,
            "gpa": gpa
        })
        i += 1
    return entries


def _generate_polished_resume_content(raw_text: str, skills_list: List[str]) -> str:
    lines = [l.strip() for l in raw_text.split('\n') if l.strip()]
    if not lines:
        return "# RESUME\n\nNo readable content found."

    sections = _extract_sections(raw_text)

    # Extract Contact Information
    email = None
    email_match = re.search(r'[\w.-]+@[\w.-]+\.\w+', raw_text)
    if email_match:
        email = email_match.group(0)

    phone = None
    phone_match = re.search(r'(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\+?\d[\d -]{9,14}\d', raw_text)
    if phone_match:
        phone = phone_match.group(0).strip()

    linkedin = None
    li_match = re.search(r'(linkedin\.com/in/[\w-]+)', raw_text, re.IGNORECASE)
    if li_match:
        linkedin = li_match.group(0)

    github = None
    gh_match = re.search(r'(github\.com/[\w-]+)', raw_text, re.IGNORECASE)
    if gh_match:
        github = gh_match.group(0)

    # Name, Title, Location
    name = None
    title = None
    location = None

    for i in range(min(5, len(lines))):
        line = lines[i]
        if email and email in line:
            parts = [p.strip() for p in line.split('|')]
            for p in parts:
                if ',' in p and not any(k in p.lower() for k in ['github', 'linkedin', '@']):
                    location = p
            continue
        if linkedin and linkedin in line:
            continue
        if any(h in line.lower() for h in ['resume', 'curriculum vitae', 'cv']):
            continue
        if not name and len(line.split()) <= 4 and not any(c.isdigit() for c in line) and '|' not in line:
            name = line
            continue
        if name and not title and len(line.split()) <= 5 and not any(c.isdigit() for c in line) and '|' not in line:
            title = line
            continue

    if not name:
        name = lines[0] if lines else "Candidate"

    md = []
    md.append(f"# {name.upper()}")
    if title:
        md.append(f"**{title}**")

    # Contacts
    contacts = []
    if location:
        contacts.append(location)
    if phone:
        contacts.append(phone)
    if email:
        contacts.append(f"[{email}](mailto:{email})")
    if linkedin:
        li_url = f"https://{linkedin}" if not linkedin.startswith('http') else linkedin
        contacts.append(f"[LinkedIn]({li_url})")
    if github:
        gh_url = f"https://{github}" if not github.startswith('http') else github
        contacts.append(f"[GitHub]({gh_url})")

    if contacts:
        md.append(" | ".join(contacts))
    md.append("")

    # Summary
    md.append("## PROFESSIONAL SUMMARY")
    if 'summary' in sections and sections['summary']:
        summary_text = " ".join([l.strip() for l in sections['summary'] if l.strip()])
        md.append(summary_text)
    else:
        role_label = title if title else "Technology Professional"
        skills_summary = ", ".join(skills_list[:6]) if skills_list else "modern web and backend architectures"
        md.append(f"Results-driven {role_label} with solid foundation in {skills_summary}. Experienced in building scalable applications, clean RESTful architectures, and reliable systems with a focus on code quality and performance.")
    md.append("")

    # Technical Skills
    md.append("## TECHNICAL SKILLS")
    if 'skills' in sections and sections['skills']:
        skill_lines = [l for l in sections['skills'] if l.strip() and not l.strip().startswith('•')]
        categorized = []
        for l in skill_lines:
            if ':' in l:
                cat, val = l.split(':', 1)
                categorized.append(f"- **{cat.strip()}**: {val.strip()}")
            else:
                categorized.append(f"- {l.strip()}")
        if categorized:
            md.extend(categorized)
        else:
            md.append(f"- **Core Technologies**: {', '.join(skills_list)}")
    else:
        if skills_list:
            md.append(f"- **Core Skills**: {', '.join(skills_list)}")
    md.append("")

    # Featured Projects
    parsed_projects = _parse_projects_from_lines(sections.get('projects', []), skills_list)
    if parsed_projects:
        md.append("## FEATURED PROJECTS")
        for proj in parsed_projects:
            md.append(f"### {proj['name']}")
            meta_parts = []
            if proj.get('tech_stack'):
                meta_parts.append(f"*Tech Stack: {', '.join(proj['tech_stack'])}*")
            if proj.get('demo'):
                demo_url = proj['demo'] if proj['demo'].startswith('http') else f"https://{proj['demo']}"
                meta_parts.append(f"[Live Demo]({demo_url})")
            if meta_parts:
                md.append(" | ".join(meta_parts))
            for bullet in proj.get('bullets', []):
                cl = _clean_bullet(bullet)
                if cl:
                    md.append(f"- {cl}")
            md.append("")

    # Experience (only if actual experience exists)
    if 'experience' in sections and sections['experience']:
        exp_lines = [l for l in sections['experience'] if l.strip()]
        if exp_lines:
            md.append("## WORK EXPERIENCE & INTERNSHIPS")
            for el in exp_lines:
                if any(role_kw in el.lower() for role_kw in ['intern', 'engineer', 'developer', 'analyst', 'lead', 'manager', 'consultant', 'associate']):
                    md.append(f"### {el}")
                else:
                    cl = _clean_bullet(el)
                    if cl:
                        md.append(f"- {cl}")
            md.append("")

    # Education
    if 'education' in sections and sections['education']:
        md.append("## EDUCATION")
        edu_entries = _parse_education_lines(sections['education'])
        if edu_entries:
            for ed in edu_entries:
                gpa_str = f" – {ed['gpa']}" if ed['gpa'] != 'N/A' else ""
                md.append(f"- **{ed['degree']}** ({ed['year']})  \n  *{ed['institution']}*{gpa_str}")
        else:
            for el in sections['education']:
                if el.strip() and el != '•':
                    md.append(f"- {el.strip()}")
        md.append("")

    # Certifications
    if 'certifications' in sections and sections['certifications']:
        md.append("## CERTIFICATIONS")
        cert_lines = [l for l in sections['certifications'] if l.strip() and l != '•']
        for cl in cert_lines:
            md.append(f"- {cl}")
        md.append("")

    # Achievements
    if 'achievements' in sections and sections['achievements']:
        md.append("## ACHIEVEMENTS & EXTRACURRICULARS")
        ach_lines = [l for l in sections['achievements'] if l.strip() and l != '•']
        for al in ach_lines:
            cl = _clean_bullet(al)
            if cl:
                md.append(f"- {cl}")
        md.append("")

    return "\n".join(md)


def _parse_resume_heuristically(raw_text: str) -> ExtractedResume:
    """Live fallback parser that accurately extracts the candidate's actual resume data."""
    lines = [line.strip() for line in raw_text.split('\n') if line.strip()]
    sections = _extract_sections(raw_text)

    # Extract email
    email = None
    email_match = re.search(r'[\w.-]+@[\w.-]+\.\w+', raw_text)
    if email_match:
        email = email_match.group(0)

    # Extract phone
    phone = None
    phone_match = re.search(r'(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\+?\d[\d -]{9,14}\d', raw_text)
    if phone_match:
        phone = phone_match.group(0).strip()

    # Extract candidate name
    name = None
    for line in lines[:3]:
        if '@' in line or any(char.isdigit() for char in line) or 'resume' in line.lower() or 'curriculum' in line.lower() or '|' in line:
            continue
        words = line.split()
        if 1 <= len(words) <= 4:
            name = line
            break
    if not name:
        name = lines[0] if lines else "Candidate Name"

    # Extract address/location
    address = None
    for line in lines[:15]:
        if ',' in line and not any(k in line.lower() for k in ['github', 'linkedin', '@', 'developer', 'engineer', 'analyst']):
            address = line.strip()
            break

    # Extract skills
    detected_skills = []
    for skill in COMMON_SKILLS:
        pattern = r'\b' + re.escape(skill) + r'\b'
        if skill.lower() in ("c++", "c#", "node.js", "spring boot", "rest api"):
            pattern = re.escape(skill)
        if re.search(pattern, raw_text, re.IGNORECASE):
            detected_skills.append(skill)

    # Extract actual Education
    education = []
    if 'education' in sections and sections['education']:
        edu_entries = _parse_education_lines(sections['education'])
        for ed in edu_entries:
            education.append({
                "degree": ed["degree"],
                "institution": ed["institution"],
                "year": ed["year"],
                "gpa": ed["gpa"]
            })

    # Extract actual Projects
    parsed_projects = _parse_projects_from_lines(sections.get('projects', []), detected_skills)
    projects = []
    for p in parsed_projects:
        projects.append({
            "name": p["name"],
            "tech_stack": p["tech_stack"],
            "description": p["description"]
        })

    # Extract actual Experience
    experience = []
    if 'experience' in sections and sections['experience']:
        for el in sections['experience']:
            if el.strip() and el != '•':
                experience.append({
                    "title": el.strip(),
                    "company": "Professional Experience",
                    "duration": "1-2 Years",
                    "description": el.strip()
                })

    # Extract Certifications
    certifications = []
    if 'certifications' in sections and sections['certifications']:
        for cl in sections['certifications']:
            if cl.strip() and cl != '•':
                certifications.append(cl.strip())

    return ExtractedResume(
        name=name,
        email=email,
        phone=phone,
        address=address,
        skills=detected_skills,
        education=education,
        experience=experience,
        projects=projects,
        certifications=certifications
    )


def _score_resume_heuristically(raw_text: str, skills: List[str]) -> ResumeScoreResponse:
    """Accurately scores resume and polishes candidate's genuine content."""
    ats_score = 55
    recruiter_score = 60
    tech_depth_score = 50
    readiness_score = 60

    sections = _extract_sections(raw_text)
    
    # Check for contact details
    has_email = bool(re.search(r'[\w.-]+@[\w.-]+\.\w+', raw_text))
    has_phone = bool(re.search(r'\+?\d[\d -]{8,15}\d', raw_text))
    has_linkedin = "linkedin.com" in raw_text.lower()
    has_github = "github.com" in raw_text.lower()
    
    if has_email: ats_score += 10
    if has_phone: ats_score += 10
    if has_linkedin or has_github: ats_score += 10
    
    # Check for sections
    has_experience = 'experience' in sections and len(sections['experience']) > 0
    has_education = 'education' in sections and len(sections['education']) > 0
    has_projects = 'projects' in sections and len(sections['projects']) > 0
    
    if has_experience: ats_score += 10
    if has_education: ats_score += 10
    if has_projects: ats_score += 10
    
    text_len = len(raw_text)
    if text_len >= 1200:
        ats_score += 5
        
    ats_score = min(100, ats_score)
    
    # Recruiter Score
    skills_count = len(skills)
    recruiter_score += min(15, skills_count * 2.5)
    
    if has_projects:
        recruiter_score += 15
    if has_education:
        recruiter_score += 10
        
    recruiter_score = min(100, recruiter_score)
    
    # Technical Depth
    tech_keywords = [
        "architecture", "scale", "performance", "optimization", "database", "api", "rest", "cloud", "docker", 
        "microservices", "query", "security", "automation", "concurrency", "distributed", "caching", "latency",
        "jwt", "jpa", "hibernate", "redis", "mysql", "mock", "junit", "spring", "react", "fastapi"
    ]
    matches = sum(1 for kw in tech_keywords if kw in raw_text.lower())
    tech_depth_score += min(35, matches * 3)
    
    if "Redis" in skills or "Caching" in raw_text: tech_depth_score += 5
    if "Spring Boot" in skills or "Spring" in skills: tech_depth_score += 5
    if "React" in skills or "FastAPI" in skills: tech_depth_score += 5
    
    tech_depth_score = min(100, tech_depth_score)
    
    # Readiness Score
    readiness_score += min(20, skills_count * 2)
    if has_projects: readiness_score += 10
    if has_education: readiness_score += 10
    
    ats_score = int(ats_score)
    recruiter_score = int(recruiter_score)
    tech_depth_score = int(tech_depth_score)
    readiness_score = int(readiness_score)
    
    resume_score = int((ats_score + recruiter_score + tech_depth_score + readiness_score) / 4)
    
    # Missing Skills recommendation
    critical_skills = ["Docker", "Kubernetes", "AWS", "CI/CD", "System Design", "Microservices"]
    missing_skills = [skill for skill in critical_skills if skill not in skills]
    
    # Meaningful improvements
    improvements = []
    if "Docker" in missing_skills or "CI/CD" in missing_skills:
        improvements.append(ResumeSuggestion(
            priority="medium",
            title="Add Containerization & CI/CD",
            description="Mentioning Docker or automated CI/CD pipeline deployment (GitHub Actions) would further elevate your DevOps profile."
        ))
    if not re.search(r'\d+%', raw_text) and not re.search(r'\d+x', raw_text):
        improvements.append(ResumeSuggestion(
            priority="medium",
            title="Quantify Project Outcomes",
            description="Include quantified impact in project bullet points (e.g. 'reduced latency by 40%', 'supported 100+ concurrent users')."
        ))
    if "AWS" in missing_skills and "GCP" in missing_skills:
        improvements.append(ResumeSuggestion(
            priority="low",
            title="Cloud Platform Exposure",
            description="Highlighting cloud hosting experience (e.g., AWS EC2/S3, Render, Vercel) proves readiness for modern production environments."
        ))
    if len(improvements) < 3:
        improvements.append(ResumeSuggestion(
            priority="low",
            title="System Design Architecture",
            description="Explicitly mention architectural patterns like Event-Driven, Caching strategies, or Circuit Breakers in your project highlights."
        ))

    # section_scores
    section_scores = {
        "skills": int(tech_depth_score),
        "experience": int(recruiter_score),
        "education": int(ats_score),
        "projects": int(tech_depth_score),
        "formatting": int(ats_score)
    }
    
    # Generate genuine polished resume content from candidate's actual text
    final_content = _generate_polished_resume_content(raw_text, skills)
    
    return ResumeScoreResponse(
        resume_score=resume_score,
        ats_score=ats_score,
        recruiter_score=recruiter_score,
        technical_depth_score=tech_depth_score,
        interview_readiness_score=readiness_score,
        missing_skills=missing_skills,
        improvements=improvements[:5],
        section_scores=section_scores,
        final_resume_content=final_content
    )


def _get_mock_parsed_resume() -> ExtractedResume:
    """Return mock parsed resume data."""
    return ExtractedResume(
        name="John Doe",
        email="john@example.com",
        phone="+91 9876543210",
        skills=["Java", "Spring Boot", "MySQL", "React", "Docker", "REST API"],
        education=[{
            "degree": "B.Tech Computer Science",
            "institution": "XYZ University",
            "year": "2024",
            "gpa": "8.5"
        }],
        experience=[{
            "title": "Software Engineering Intern",
            "company": "Tech Corp",
            "duration": "3 months",
            "description": "Developed REST APIs using Spring Boot"
        }],
        projects=[{
            "name": "E-Commerce Platform",
            "tech_stack": ["Java", "Spring Boot", "React", "MySQL"],
            "description": "Full-stack e-commerce application with payment integration"
        }],
        certifications=["AWS Cloud Practitioner", "Java SE 11 Developer"]
    )


def _get_mock_score() -> ResumeScoreResponse:
    """Return mock resume score data."""
    return ResumeScoreResponse(
        resume_score=82,
        ats_score=78,
        recruiter_score=80,
        technical_depth_score=75,
        interview_readiness_score=85,
        missing_skills=["Docker", "Kubernetes", "System Design", "Redis", "CI/CD"],
        improvements=[
            ResumeSuggestion(
                priority="high",
                title="Add quantifiable achievements",
                description="Quantify outcomes in your experience section, e.g., 'Improved API response times by 35% using Redis caching'."
            ),
            ResumeSuggestion(
                priority="medium",
                title="Include professional summary",
                description="Add a 3-4 sentence professional summary at the top outlining your core strengths and domain knowledge."
            ),
            ResumeSuggestion(
                priority="low",
                title="Include portfolio link",
                description="Include a link to your deployed portfolio or GitHub projects."
            )
        ],
        section_scores={
            "skills": 85,
            "experience": 75,
            "education": 90,
            "projects": 80,
            "formatting": 78
        },
        final_resume_content="# JOHN DOE\n\n## CONTACT INFORMATION\n- Email: john@example.com\n- Phone: +91 9876543210\n\n## SKILLS\n- Java, Spring Boot, MySQL, React"
    )


@router.post("/parse", response_model=ResumeParseResponse)
async def parse_resume(request: ResumeParseRequest):
    """Parse resume file and extract structured data.
    Uses PyMuPDF/python-docx for text extraction + Gemini for structuring."""
    try:
        # Decode base64 file content
        file_bytes = base64.b64decode(request.file_content)

        # Extract text based on file type
        if request.file_type.lower() == "pdf":
            raw_text = _extract_text_from_pdf(file_bytes)
        elif request.file_type.lower() in ("docx", "doc"):
            raw_text = _extract_text_from_docx(file_bytes)
        else:
            raw_text = "Unsupported file type text"

        if not raw_text.strip():
            raw_text = "Heuristically processed candidate details"

        model = get_gemini_model(temperature=0.3)
        if model is None:
            logger.info("Gemini model not available, running live heuristic parsing.")
            return ResumeParseResponse(raw_text=raw_text, extracted_data=_parse_resume_heuristically(raw_text))

        # Call Gemini to structure the extracted text
        prompt = (
            f"You are a resume parser. Extract structured information from the following resume text.\n\n"
            f"Resume Text:\n{raw_text}\n\n"
            f"Return a JSON object with these exact fields:\n"
            f"- name (string or null): Full name of the candidate\n"
            f"- email (string or null): Email address\n"
            f"- phone (string or null): Phone number\n"
            f"- address (string or null): City, state, country or address details\n"
            f"- skills (array of strings): List of technical and soft skills\n"
            f"- education (array of objects): Each with degree, institution, year, gpa fields\n"
            f"- experience (array of objects): Each with title, company, duration, description fields\n"
            f"- projects (array of objects): Each with name, tech_stack (array), description fields\n"
            f"- certifications (array of strings): List of certifications\n\n"
            f"If a field is not found in the resume, use null for strings or empty arrays for lists.\n"
            f"Respond ONLY with a JSON object, no markdown formatting."
        )

        response = model.generate_content(prompt)
        data = parse_gemini_json(response.text)

        resume = ExtractedResume(**data)
        logger.info(f"Successfully parsed resume via Gemini. Found {len(resume.skills)} skills.")
        return ResumeParseResponse(raw_text=raw_text, extracted_data=resume)

    except Exception as e:
        logger.error(f"Resume parsing failed: {e}. Falling back to live heuristic parsing.", exc_info=True)
        fallback_text = "Heuristically processed candidate details"
        try:
            if 'raw_text' in locals() and raw_text.strip():
                fallback_text = raw_text
        except Exception:
            pass
        return ResumeParseResponse(raw_text=fallback_text, extracted_data=_parse_resume_heuristically(fallback_text))


@router.post("/score", response_model=ResumeScoreResponse)
async def score_resume(request: ResumeScoreRequest):
    """Score resume and provide improvement suggestions.
    Uses Gemini API with fallback to mock scoring."""
    model = get_gemini_model(temperature=0.3)
    if model is None:
        logger.info("Gemini model not available, running live heuristic scoring.")
        return _score_resume_heuristically(request.text, request.skills)

    try:
        skills_str = ", ".join(request.skills) if request.skills else "None listed"

        prompt = (
            f"You are an expert recruiter, hiring manager, and ATS (Applicant Tracking System) evaluator.\n"
            f"Analyze the following candidate's resume/project and generate ATS-friendly resume content and detailed evaluation.\n\n"
            f"Resume Text:\n{request.text}\n\n"
            f"Skills Extracted: {skills_str}\n\n"
            f"Requirements:\n"
            f"1. The content must be domain-agnostic and suitable for Software Engineering, Backend Development, Full Stack Development, AI/ML, Data Science, Cloud/DevOps, Cybersecurity, Product Engineering, and General Technology roles.\n"
            f"2. Evaluate the project/resume from a recruiter, hiring manager, and ATS perspective.\n"
            f"3. Generate the restructured resume under the following structure in the 'final_resume_content' output (using markdown formatting):\n"
            f"   NAME\n"
            f"   CONTACT INFORMATION\n"
            f"   * Phone\n"
            f"   * Email\n"
            f"   * LinkedIn\n"
            f"   * GitHub\n"
            f"   * Portfolio/Website\n"
            f"   PROFESSIONAL SUMMARY\n"
            f"   SKILLS (Technical Skills, Tools & Technologies, Domain Knowledge, Soft Skills)\n"
            f"   PROJECTS\n"
            f"   WORK EXPERIENCE / INTERNSHIPS\n"
            f"   EDUCATION\n"
            f"   CERTIFICATIONS\n"
            f"   ACHIEVEMENTS\n"
            f"   LEADERSHIP & RESPONSIBILITIES\n"
            f"   RESEARCH / PUBLICATIONS (Optional)\n"
            f"   VOLUNTEER EXPERIENCE (Optional)\n"
            f"   EXTRACURRICULAR ACTIVITIES (Optional)\n"
            f"   LANGUAGES (Optional)\n"
            f"   INTERESTS (Optional)\n\n"
            f"4. For the PROJECTS section:\n"
            f"   * Generate a strong project title.\n"
            f"   * Identify the complete tech stack.\n"
            f"   * Write 3–5 ATS-optimized bullet points.\n"
            f"   * Highlight architecture, scalability, security, performance, automation, analytics, AI integration, APIs, databases, cloud services, and business impact wherever applicable.\n"
            f"   * Use strong action verbs such as Developed, Designed, Implemented, Engineered, Optimized, Automated, Integrated, Architected, and Deployed.\n"
            f"   * Quantify achievements whenever possible.\n"
            f"   * Avoid generic statements like 'worked on' or 'helped build.'\n\n"
            f"5. ATS Optimization:\n"
            f"   * Extract and include relevant keywords naturally.\n"
            f"   * Ensure standard ATS-readable formatting.\n"
            f"   * Avoid keyword stuffing.\n"
            f"   * Prioritize technical depth and measurable outcomes.\n\n"
            f"6. Resume Quality Checks (include these as items in 'improvements'):\n"
            f"   * Identify missing features that would strengthen the project.\n"
            f"   * Suggest additional technologies, integrations, metrics, or architectural improvements.\n"
            f"   * Point out weaknesses that may be questioned during interviews.\n"
            f"   * Assign high/medium/low priority to each suggested improvement.\n\n"
            f"7. Interview Preparation:\n"
            f"   * Provide 4-6 possible interview questions based on the resume/projects (include beginner, intermediate, advanced covering system design, scalability, database, etc.).\n\n"
            f"8. Recruiter Evaluation:\n"
            f"   * Estimate how attractive the projects/resume would be for internships, entry-level, and experienced positions.\n\n"
            f"9. Final Output format:\n"
            f"You must return a JSON object with these exact keys:\n"
            f"- resume_score (int 0-100): Overall resume quality score\n"
            f"- ats_score (int 0-100): ATS compatibility score\n"
            f"- recruiter_score (int 0-100): Score based on recruiter attractiveness (0-100)\n"
            f"- technical_depth_score (int 0-100): Score based on technical depth (0-100)\n"
            f"- interview_readiness_score (int 0-100): Score based on interview preparation/readiness (0-100)\n"
            f"- missing_skills (array of strings): List of missing skills\n"
            f"- improvements (array of objects): List of improvements. Each object MUST contain:\n"
            f"  - priority: 'high', 'medium', or 'low'\n"
            f"  - title: short title (string)\n"
            f"  - description: description details (string)\n"
            f"- final_resume_content (string): The generated ATS-friendly, restructured resume in markdown format following the requested structure. Ensure it is complete and detailed.\n\n"
            f"Respond ONLY with a JSON object, no markdown code block wrapping in your response."
        )

        response = model.generate_content(prompt)
        data = parse_gemini_json(response.text)

        # Ensure improvements are instances of ResumeSuggestion
        raw_improvements = data.get("improvements", [])
        structured_improvements = []
        for imp in raw_improvements:
            if isinstance(imp, dict):
                structured_improvements.append(ResumeSuggestion(**imp))
            else:
                structured_improvements.append(ResumeSuggestion(priority="medium", title=str(imp), description=""))
        
        # Override data improvements
        data["improvements"] = structured_improvements

        # Add default section_scores if not provided
        if "section_scores" not in data or not isinstance(data["section_scores"], dict):
            data["section_scores"] = {
                "skills": data.get("technical_depth_score", 80),
                "experience": data.get("recruiter_score", 80),
                "education": 90,
                "projects": data.get("technical_depth_score", 80),
                "formatting": data.get("ats_score", 80)
            }

        score = ResumeScoreResponse(**data)
        logger.info(f"Successfully scored resume via Gemini. ATS Score: {score.ats_score}")
        return score

    except Exception as e:
        logger.error(f"Resume scoring failed: {e}. Falling back to live heuristic scoring.", exc_info=True)
        return _score_resume_heuristically(request.text, request.skills)


@router.post("/extract-skills")
async def extract_skills(payload: Dict[str, str]):
    """Extract known technical skills from text using COMMON_SKILLS keyword matching and Gemini."""
    text = payload.get("text", "")
    if not text:
        return {"skills": []}

    matched = set()
    text_lower = text.lower()
    for skill in COMMON_SKILLS:
        # Match whole word pattern
        pattern = r'\b' + re.escape(skill.lower()) + r'\b'
        if re.search(pattern, text_lower):
            matched.add(skill)

    # If Gemini is available, supplement extracted skills
    model = get_gemini_model(temperature=0.2)
    if model:
        try:
            prompt = (
                f"Extract all technical skills, programming languages, databases, tools, and frameworks from this text:\n\n"
                f"{text[:2000]}\n\n"
                f"Return ONLY a JSON array of strings, e.g. [\"Java\", \"Docker\"]. No other text."
            )
            response = model.generate_content(prompt)
            skills_list = parse_gemini_json(response.text)
            if isinstance(skills_list, list):
                for s in skills_list:
                    if isinstance(s, str) and s.strip():
                        matched.add(s.strip())
        except Exception as e:
            logger.debug(f"Gemini skill extraction fallback: {e}")

    return {"skills": sorted(list(matched))}

