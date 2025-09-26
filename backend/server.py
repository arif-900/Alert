from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import smtplib
from email.mime.text import MimeText
from email.mime.multipart import MimeMultipart
import numpy as np
from sklearn.ensemble import RandomForestClassifier
import joblib
import threading
import asyncio
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB Atlas connection
mongo_url = "mongodb+srv://ariffmolla42_db_user:aumywgwmC2Lrs1r1@alert.grp9rqy.mongodb.net/?retryWrites=true&w=majority&appName=Alert"
client = AsyncIOMotorClient(mongo_url)
db = client["alertrx_db"]

# JWT Configuration
JWT_SECRET = "your-secret-key-change-in-production"
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# SMTP Configuration
SMTP_EMAIL = "ariffmolla42@gmail.com"
SMTP_PASSWORD = "szzp vzpy xqvx nrca"

app = FastAPI(title="AlertRx API")
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# Pydantic Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    full_name: str
    phone: Optional[str] = None
    role: str = "patient"  # patient or caregiver
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_active: bool = True

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    phone: Optional[str] = None
    role: str = "patient"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class EmergencyContact(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    email: EmailStr
    phone: Optional[str] = None
    relationship: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class EmergencyContactCreate(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    relationship: str

class Symptom(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category: str  # vital_signs, pain, respiratory, neurological, custom
    severity_scale: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SymptomLog(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    patient_id: Optional[str] = None  # For caregivers logging for patients
    symptoms: List[dict]  # [{"symptom_id": str, "severity": int, "notes": str}]
    emergency_prediction: float
    risk_level: str  # low, medium, high, critical
    alert_sent: bool = False
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SymptomLogCreate(BaseModel):
    patient_id: Optional[str] = None
    symptoms: List[dict]
    additional_notes: Optional[str] = None

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: User

# ML Model Setup
class MLPredictor:
    def __init__(self):
        self.model = None
        self.symptom_mapping = {}
        self._initialize_model()
    
    def _initialize_model(self):
        # Create sample training data for demo
        # Features: fever, chest_pain, difficulty_breathing, heart_rate_high, blood_pressure_high, 
        #          headache, nausea, fatigue, dizziness, custom_symptom_severity
        X_train = np.array([
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 3],  # Low risk
            [1, 1, 0, 1, 0, 1, 0, 1, 0, 5],  # Medium risk
            [1, 1, 1, 1, 1, 0, 1, 1, 1, 8],  # High risk
            [0, 1, 1, 1, 1, 1, 1, 1, 1, 9],  # Critical
            [0, 0, 0, 0, 0, 1, 0, 0, 0, 2],  # Low risk
            [1, 0, 1, 0, 0, 0, 0, 1, 0, 4],  # Medium risk
            [1, 1, 1, 1, 0, 1, 1, 1, 0, 7],  # High risk
            [0, 1, 1, 1, 1, 0, 1, 1, 1, 9],  # Critical
        ])
        
        # Labels: 0=low, 1=medium, 2=high, 3=critical
        y_train = np.array([0, 1, 2, 3, 0, 1, 2, 3])
        
        # Train Random Forest model
        self.model = RandomForestClassifier(n_estimators=100, random_state=42)
        self.model.fit(X_train, y_train)
        
        # Symptom mapping for prediction
        self.symptom_mapping = {
            "fever": 0, "chest_pain": 1, "difficulty_breathing": 2,
            "heart_rate_high": 3, "blood_pressure_high": 4, "headache": 5,
            "nausea": 6, "fatigue": 7, "dizziness": 8, "custom_severity": 9
        }
    
    def predict_emergency(self, symptoms_data):
        # Convert symptoms to feature vector
        features = np.zeros(10)
        custom_severity_sum = 0
        custom_count = 0
        
        for symptom in symptoms_data:
            symptom_name = symptom.get('name', '').lower().replace(' ', '_')
            severity = symptom.get('severity', 0)
            
            if symptom_name in self.symptom_mapping:
                features[self.symptom_mapping[symptom_name]] = 1 if severity > 0 else 0
            else:
                # Custom symptom
                custom_severity_sum += severity
                custom_count += 1
        
        # Set custom severity average
        if custom_count > 0:
            features[9] = custom_severity_sum / custom_count
        
        # Predict probability
        prediction_proba = self.model.predict_proba([features])[0]
        risk_score = np.max(prediction_proba)
        risk_class = np.argmax(prediction_proba)
        
        risk_levels = ["low", "medium", "high", "critical"]
        return risk_score, risk_levels[risk_class]

# Initialize ML predictor
ml_predictor = MLPredictor()

# Utility functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        
        return User(**user)
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Email alert function
def send_email_alert(to_email: str, subject: str, body: str):
    try:
        msg = MimeMultipart()
        msg['From'] = SMTP_EMAIL
        msg['To'] = to_email
        msg['Subject'] = subject
        
        msg.attach(MimeText(body, 'html'))
        
        server = smtplib.SMTP('smtp.gmail.com', 587)
        server.starttls()
        server.login(SMTP_EMAIL, SMTP_PASSWORD)
        text = msg.as_string()
        server.sendmail(SMTP_EMAIL, to_email, text)
        server.quit()
        
        logging.info(f"Email alert sent to {to_email}")
    except Exception as e:
        logging.error(f"Failed to send email to {to_email}: {str(e)}")

# API Routes
@api_router.post("/auth/signup", response_model=TokenResponse)
async def signup(user_data: UserCreate):
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Validate password strength
    if len(user_data.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    
    # Create user
    hashed_password = hash_password(user_data.password)
    user_dict = user_data.dict()
    user_dict.pop('password')
    user = User(**user_dict)
    
    user_doc = user.dict()
    user_doc['password'] = hashed_password
    
    await db.users.insert_one(user_doc)
    
    # Create access token
    access_token = create_access_token(data={"sub": user.id})
    
    return TokenResponse(access_token=access_token, token_type="bearer", user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"email": user_data.email})
    if not user or not verify_password(user_data.password, user['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user_obj = User(**user)
    access_token = create_access_token(data={"sub": user_obj.id})
    
    return TokenResponse(access_token=access_token, token_type="bearer", user=user_obj)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@api_router.post("/emergency-contacts", response_model=EmergencyContact)
async def create_emergency_contact(
    contact_data: EmergencyContactCreate,
    current_user: User = Depends(get_current_user)
):
    contact = EmergencyContact(user_id=current_user.id, **contact_data.dict())
    await db.emergency_contacts.insert_one(contact.dict())
    return contact

@api_router.get("/emergency-contacts", response_model=List[EmergencyContact])
async def get_emergency_contacts(current_user: User = Depends(get_current_user)):
    contacts = await db.emergency_contacts.find({"user_id": current_user.id}).to_list(100)
    return [EmergencyContact(**contact) for contact in contacts]

@api_router.get("/symptoms", response_model=List[Symptom])
async def get_symptoms():
    # Default symptoms
    default_symptoms = [
        {"name": "Fever", "category": "vital_signs"},
        {"name": "Chest Pain", "category": "pain"},
        {"name": "Difficulty Breathing", "category": "respiratory"},
        {"name": "High Heart Rate", "category": "vital_signs"},
        {"name": "High Blood Pressure", "category": "vital_signs"},
        {"name": "Headache", "category": "pain"},
        {"name": "Nausea", "category": "pain"},
        {"name": "Fatigue", "category": "neurological"},
        {"name": "Dizziness", "category": "neurological"},
    ]
    
    symptoms = []
    for symptom_data in default_symptoms:
        symptom = Symptom(**symptom_data)
        symptoms.append(symptom)
    
    # Get custom symptoms from database
    custom_symptoms = await db.symptoms.find({"category": "custom"}).to_list(100)
    symptoms.extend([Symptom(**symptom) for symptom in custom_symptoms])
    
    return symptoms

@api_router.post("/symptoms/log", response_model=SymptomLog)
async def log_symptoms(
    symptom_data: SymptomLogCreate,
    current_user: User = Depends(get_current_user)
):
    # Predict emergency level
    risk_score, risk_level = ml_predictor.predict_emergency(symptom_data.symptoms)
    
    # Create symptom log
    log = SymptomLog(
        user_id=current_user.id,
        patient_id=symptom_data.patient_id,
        symptoms=symptom_data.symptoms,
        emergency_prediction=float(risk_score),
        risk_level=risk_level,
        alert_sent=False
    )
    
    await db.symptom_logs.insert_one(log.dict())
    
    # Send alerts if high risk
    if risk_level in ["high", "critical"]:
        # Get emergency contacts
        contacts = await db.emergency_contacts.find({"user_id": current_user.id}).to_list(100)
        
        # Send email alerts in background thread
        def send_alerts():
            subject = f"🚨 AlertRx Emergency Alert - {risk_level.upper()} Risk"
            body = f"""
            <h2>Emergency Health Alert</h2>
            <p><strong>Patient:</strong> {current_user.full_name}</p>
            <p><strong>Risk Level:</strong> {risk_level.upper()}</p>
            <p><strong>Prediction Score:</strong> {risk_score:.2%}</p>
            <p><strong>Timestamp:</strong> {log.timestamp.strftime('%Y-%m-%d %H:%M:%S UTC')}</p>
            
            <h3>Reported Symptoms:</h3>
            <ul>
            """
            
            for symptom in symptom_data.symptoms:
                body += f"<li>{symptom.get('name', 'Unknown')}: Severity {symptom.get('severity', 0)}/10</li>"
            
            body += """
            </ul>
            
            <p><strong>Additional Notes:</strong> {}</p>
            
            <p style="color: red;"><strong>Please contact the patient immediately or seek emergency medical attention.</strong></p>
            """.format(symptom_data.additional_notes or "None")
            
            # Send to user
            send_email_alert(current_user.email, subject, body)
            
            # Send to emergency contacts
            for contact in contacts:
                send_email_alert(contact['email'], subject, body)
        
        # Run email sending in background thread
        threading.Thread(target=send_alerts).start()
        
        # Update alert sent status
        await db.symptom_logs.update_one(
            {"id": log.id}, 
            {"$set": {"alert_sent": True}}
        )
    
    return log

@api_router.get("/symptom-logs", response_model=List[SymptomLog])
async def get_symptom_logs(current_user: User = Depends(get_current_user)):
    logs = await db.symptom_logs.find({"user_id": current_user.id}).sort("timestamp", -1).to_list(100)
    return [SymptomLog(**log) for log in logs]

@api_router.post("/symptoms/custom", response_model=Symptom)
async def create_custom_symptom(name: str, current_user: User = Depends(get_current_user)):
    symptom = Symptom(name=name, category="custom")
    await db.symptoms.insert_one(symptom.dict())
    return symptom

# Initialize default symptoms in database
@app.on_event("startup")
async def startup_event():
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id")
    await db.emergency_contacts.create_index("user_id")
    await db.symptom_logs.create_index("user_id")
    await db.symptom_logs.create_index("timestamp")
    
    logging.info("AlertRx API started successfully")

# Include router
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()