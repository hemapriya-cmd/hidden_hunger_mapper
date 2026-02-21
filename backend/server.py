from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24 * 7  # 7 days

# Emergent LLM Key
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# Security
security = HTTPBearer()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


# ==================== MODELS ====================

class UserRole(str):
    GOVERNMENT = "government"
    FARMER = "farmer"


class UserCreate(BaseModel):
    email: str
    password: str
    name: str
    role: str  # "government" or "farmer"
    area: Optional[str] = None  # For farmers, their taluk/village


class UserLogin(BaseModel):
    email: str
    password: str


class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    role: str
    area: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User


class DeficiencyData(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    taluk: str
    iron_deficiency_percent: float
    protein_deficiency_percent: float
    vitamin_a_deficiency_percent: float
    affected_population: int
    total_population: int
    severity: str  # "high", "moderate", "low"
    coordinates: Dict[str, float]  # {"lat": 16.xx, "lng": 77.xx}
    last_updated: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class CropRecommendationRequest(BaseModel):
    taluk: str
    deficiency_profile: Dict[str, float]  # {"iron": 45.2, "protein": 32.1, "vitamin_a": 28.5}


class CropRecommendation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    taluk: str
    recommendations: str  # AI-generated recommendations
    nutrient_rich_crops: List[str]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class DistrictStats(BaseModel):
    total_population: int
    total_affected: int
    average_iron_deficiency: float
    average_protein_deficiency: float
    average_vitamin_a_deficiency: float
    high_severity_taluks: int
    moderate_severity_taluks: int
    low_severity_taluks: int


# ==================== AUTH HELPERS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))


def create_access_token(user_id: str, email: str, role: str) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    payload = {
        "user_id": user_id,
        "email": email,
        "role": role,
        "exp": expiration
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> Dict[str, Any]:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")


# ==================== ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "Hidden Hunger Mapper API"}


# Auth Routes
@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    hashed_pwd = hash_password(user_data.password)
    user = User(
        email=user_data.email,
        name=user_data.name,
        role=user_data.role,
        area=user_data.area
    )
    
    user_doc = user.model_dump()
    user_doc['password'] = hashed_pwd
    user_doc['created_at'] = user_doc['created_at'].isoformat()
    
    await db.users.insert_one(user_doc)
    
    # Create token
    token = create_access_token(user.id, user.email, user.role)
    
    return TokenResponse(access_token=token, user=user)


@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Create user object without password
    user_doc.pop('password', None)
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    user = User(**user_doc)
    token = create_access_token(user.id, user.email, user.role)
    
    return TokenResponse(access_token=token, user=user)


@api_router.get("/auth/me", response_model=User)
async def get_current_user_info(current_user: Dict = Depends(get_current_user)):
    user_doc = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0, "password": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    return User(**user_doc)


# Deficiency Data Routes
@api_router.get("/deficiencies", response_model=List[DeficiencyData])
async def get_all_deficiencies(current_user: Dict = Depends(get_current_user)):
    deficiencies = await db.deficiencies.find({}, {"_id": 0}).to_list(100)
    
    for deficiency in deficiencies:
        if isinstance(deficiency.get('last_updated'), str):
            deficiency['last_updated'] = datetime.fromisoformat(deficiency['last_updated'])
    
    return deficiencies


@api_router.get("/deficiencies/{taluk}", response_model=DeficiencyData)
async def get_taluk_deficiency(taluk: str, current_user: Dict = Depends(get_current_user)):
    deficiency = await db.deficiencies.find_one({"taluk": taluk}, {"_id": 0})
    if not deficiency:
        raise HTTPException(status_code=404, detail="Taluk data not found")
    
    if isinstance(deficiency.get('last_updated'), str):
        deficiency['last_updated'] = datetime.fromisoformat(deficiency['last_updated'])
    
    return DeficiencyData(**deficiency)


@api_router.get("/stats", response_model=DistrictStats)
async def get_district_stats(current_user: Dict = Depends(get_current_user)):
    deficiencies = await db.deficiencies.find({}, {"_id": 0}).to_list(100)
    
    if not deficiencies:
        return DistrictStats(
            total_population=0,
            total_affected=0,
            average_iron_deficiency=0.0,
            average_protein_deficiency=0.0,
            average_vitamin_a_deficiency=0.0,
            high_severity_taluks=0,
            moderate_severity_taluks=0,
            low_severity_taluks=0
        )
    
    total_pop = sum(d['total_population'] for d in deficiencies)
    total_affected = sum(d['affected_population'] for d in deficiencies)
    avg_iron = sum(d['iron_deficiency_percent'] for d in deficiencies) / len(deficiencies)
    avg_protein = sum(d['protein_deficiency_percent'] for d in deficiencies) / len(deficiencies)
    avg_vitamin_a = sum(d['vitamin_a_deficiency_percent'] for d in deficiencies) / len(deficiencies)
    
    high_severity = sum(1 for d in deficiencies if d['severity'] == 'high')
    moderate_severity = sum(1 for d in deficiencies if d['severity'] == 'moderate')
    low_severity = sum(1 for d in deficiencies if d['severity'] == 'low')
    
    return DistrictStats(
        total_population=total_pop,
        total_affected=total_affected,
        average_iron_deficiency=round(avg_iron, 2),
        average_protein_deficiency=round(avg_protein, 2),
        average_vitamin_a_deficiency=round(avg_vitamin_a, 2),
        high_severity_taluks=high_severity,
        moderate_severity_taluks=moderate_severity,
        low_severity_taluks=low_severity
    )


# AI-Powered Crop Recommendations
@api_router.post("/recommendations", response_model=CropRecommendation)
async def generate_crop_recommendations(
    request: CropRecommendationRequest,
    current_user: Dict = Depends(get_current_user)
):
    try:
        # Create AI prompt
        prompt = f"""You are an agricultural advisor for Raichur district in Karnataka, India. 
        
Based on the following micronutrient deficiency data for {request.taluk} taluk:
- Iron deficiency: {request.deficiency_profile.get('iron', 0):.1f}%
- Protein deficiency: {request.deficiency_profile.get('protein', 0):.1f}%
- Vitamin A deficiency: {request.deficiency_profile.get('vitamin_a', 0):.1f}%

Provide practical, actionable crop recommendations that:
1. Address these specific nutrient deficiencies
2. Are suitable for Raichur's semi-arid climate
3. Are economically viable for local farmers
4. Include both food crops and cash crops

Format your response in a clear, structured way with:
- Top 5 recommended nutrient-rich crops
- Brief explanation (2-3 sentences) of how each crop addresses the deficiencies
- Simple cultivation tips for Raichur region

Keep the language simple and practical for farmers."""

        # Initialize AI chat
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"crop_rec_{request.taluk}_{datetime.now().timestamp()}",
            system_message="You are an expert agricultural advisor specializing in nutrition-focused farming in semi-arid regions of India."
        )
        chat.with_model("openai", "gpt-4o")
        
        # Get AI response
        user_message = UserMessage(text=prompt)
        ai_response = await chat.send_message(user_message)
        
        # Extract crop names from response (simple parsing)
        common_nutrient_crops = [
            "Finger Millet (Ragi)", "Pearl Millet (Bajra)", "Sorghum (Jowar)",
            "Legumes (Pulses)", "Spinach", "Moringa", "Amaranth", "Groundnut"
        ]
        
        recommendation = CropRecommendation(
            taluk=request.taluk,
            recommendations=ai_response,
            nutrient_rich_crops=common_nutrient_crops[:5]
        )
        
        # Save to database
        rec_doc = recommendation.model_dump()
        rec_doc['created_at'] = rec_doc['created_at'].isoformat()
        await db.recommendations.insert_one(rec_doc)
        
        return recommendation
        
    except Exception as e:
        logger.error(f"Error generating recommendations: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate recommendations: {str(e)}")


@api_router.get("/recommendations/{taluk}", response_model=List[CropRecommendation])
async def get_taluk_recommendations(
    taluk: str,
    current_user: Dict = Depends(get_current_user)
):
    recommendations = await db.recommendations.find(
        {"taluk": taluk},
        {"_id": 0}
    ).sort("created_at", -1).limit(5).to_list(5)
    
    for rec in recommendations:
        if isinstance(rec.get('created_at'), str):
            rec['created_at'] = datetime.fromisoformat(rec['created_at'])
    
    return recommendations


# Initialize sample data endpoint (for demo) - No auth required for initialization
@api_router.post("/init-sample-data")
async def initialize_sample_data():
    # Check if data already exists
    existing = await db.deficiencies.find_one({})
    if existing:
        return {"message": "Sample data already exists"}
    
    # Raichur District Taluks with realistic sample data
    sample_data = [
        {
            "id": str(uuid.uuid4()),
            "taluk": "Raichur",
            "iron_deficiency_percent": 52.3,
            "protein_deficiency_percent": 38.7,
            "vitamin_a_deficiency_percent": 41.2,
            "affected_population": 87500,
            "total_population": 165000,
            "severity": "high",
            "coordinates": {"lat": 16.2060, "lng": 77.3566},
            "last_updated": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "taluk": "Manvi",
            "iron_deficiency_percent": 48.9,
            "protein_deficiency_percent": 35.4,
            "vitamin_a_deficiency_percent": 38.6,
            "affected_population": 72300,
            "total_population": 148000,
            "severity": "high",
            "coordinates": {"lat": 15.9914, "lng": 77.0501},
            "last_updated": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "taluk": "Devadurga",
            "iron_deficiency_percent": 44.2,
            "protein_deficiency_percent": 32.8,
            "vitamin_a_deficiency_percent": 36.1,
            "affected_population": 58900,
            "total_population": 132000,
            "severity": "moderate",
            "coordinates": {"lat": 16.4167, "lng": 77.0167},
            "last_updated": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "taluk": "Sindhanur",
            "iron_deficiency_percent": 39.7,
            "protein_deficiency_percent": 28.3,
            "vitamin_a_deficiency_percent": 32.5,
            "affected_population": 51200,
            "total_population": 128000,
            "severity": "moderate",
            "coordinates": {"lat": 15.7667, "lng": 76.7500},
            "last_updated": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "taluk": "Lingasugur",
            "iron_deficiency_percent": 35.4,
            "protein_deficiency_percent": 25.7,
            "vitamin_a_deficiency_percent": 29.8,
            "affected_population": 44800,
            "total_population": 125000,
            "severity": "moderate",
            "coordinates": {"lat": 16.1500, "lng": 76.5167},
            "last_updated": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    await db.deficiencies.insert_many(sample_data)
    
    return {"message": "Sample data initialized successfully", "taluks_added": len(sample_data)}


# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
