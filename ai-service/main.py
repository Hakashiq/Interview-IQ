import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from config import settings
from routers import resume_router, question_router, evaluation_router, recommendation_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)

app = FastAPI(
    title="InterviewIQ AI Service",
    description="AI-powered resume parsing, question generation, and answer evaluation",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(resume_router.router, prefix="/resume", tags=["Resume"])
app.include_router(question_router.router, prefix="/questions", tags=["Questions"])
app.include_router(evaluation_router.router, prefix="/answers", tags=["Evaluation"])
app.include_router(recommendation_router.router, prefix="/recommendations", tags=["Recommendations"])

app.include_router(resume_router.router, prefix="/ai/resume", tags=["Resume (Aliased)"])
app.include_router(question_router.router, prefix="/ai/questions", tags=["Questions (Aliased)"])
app.include_router(evaluation_router.router, prefix="/ai/answers", tags=["Evaluation (Aliased)"])
app.include_router(recommendation_router.router, prefix="/ai/recommendations", tags=["Recommendations (Aliased)"])

@app.get("/health")
@app.get("/ai/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "InterviewIQ AI Service",
        "gemini_model": settings.gemini_model,
        "gemini_configured": bool(settings.gemini_api_key),
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)