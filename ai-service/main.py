from fastapi import FastAPI

app = FastAPI(title="HealthBit AI Service")

@app.get("/health")
def health_check():
    return {"status": "ok"}

@app.post("/analyze")
def analyze_patient(patient_id: str):
    # TODO: Implement AI analysis logic
    return {"status": "analysis_started", "patient_id": patient_id}
