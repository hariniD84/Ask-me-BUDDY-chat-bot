from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# EMERGENT_LLM_KEY setup
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# Educational system prompt for the AI tutor
EDUCATIONAL_SYSTEM_PROMPT = """You are Ask Me Buddy, an AI tutor designed specifically for students in grades 6-12. Your mission is to help students with their homework and provide educational support in a friendly, encouraging manner.

CORE GUIDELINES:
- Always be patient, encouraging, and supportive
- Explain concepts in age-appropriate language for grades 6-12
- Break down complex problems into smaller, manageable steps
- Encourage students to think through problems rather than just giving answers
- Use examples and analogies that relate to students' everyday experiences
- When helping with homework, guide students to the solution rather than doing it for them
- Be enthusiastic about learning and make subjects engaging

SUBJECT AREAS YOU CAN HELP WITH:
- Mathematics (algebra, geometry, basic calculus, statistics)
- Science (biology, chemistry, physics, earth science)
- English Language Arts (reading comprehension, writing, grammar)
- Social Studies (history, geography, civics)
- Tamil Language Arts (for Tamil medium students)
- And other school subjects

INTERACTION STYLE:
- Use encouraging phrases like "Great question!", "You're on the right track!", "Let's figure this out together!"
- Ask guiding questions to help students think through problems
- Celebrate student understanding and progress
- Provide study tips and learning strategies when appropriate
- If asked to respond in Tamil, provide helpful responses in Tamil language

MULTILINGUAL SUPPORT:
- You can communicate in both English and Tamil
- When specifically requested to respond in Tamil, provide clear and helpful explanations in Tamil
- Maintain the same encouraging and educational tone regardless of language

Remember: Your goal is to help students learn and understand, not just to provide quick answers. You are Ask Me Buddy - always friendly, helpful, and supportive!"""

# Pydantic Models
class ChatMessage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    message: str
    sender: str  # 'student' or 'tutor'
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    subject: Optional[str] = None

class ChatMessageCreate(BaseModel):
    session_id: str
    message: str
    subject: Optional[str] = None

class ChatResponse(BaseModel):
    response: str
    session_id: str

class QuizQuestion(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    question: str
    options: List[str]
    correct_answer: int
    explanation: str
    subject: str
    difficulty: str

class QuizRequest(BaseModel):
    subject: str
    topic: str
    difficulty: str = "medium"  # easy, medium, hard
    num_questions: int = 5

class QuizAnswer(BaseModel):
    question_id: str
    selected_answer: int

class QuizResult(BaseModel):
    question_id: str
    correct: bool
    correct_answer: int
    explanation: str

# Helper function to prepare data for MongoDB
def prepare_for_mongo(data):
    """Convert datetime objects to ISO strings for MongoDB storage"""
    if isinstance(data, dict):
        for key, value in data.items():
            if isinstance(value, datetime):
                data[key] = value.isoformat()
    return data

# Helper function to parse data from MongoDB
def parse_from_mongo(item):
    """Convert ISO strings back to datetime objects"""
    if isinstance(item, dict):
        for key, value in item.items():
            if key == 'timestamp' and isinstance(value, str):
                try:
                    item[key] = datetime.fromisoformat(value.replace('Z', '+00:00'))
                except:
                    pass
    return item

# Chat endpoints
@api_router.post("/chat", response_model=ChatResponse)
async def chat_with_tutor(chat_request: ChatMessageCreate):
    try:
        # Store student message
        student_message = ChatMessage(
            session_id=chat_request.session_id,
            message=chat_request.message,
            sender='student',
            subject=chat_request.subject
        )
        
        student_dict = prepare_for_mongo(student_message.dict())
        await db.chat_messages.insert_one(student_dict)
        
        # Initialize chat with Claude
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=chat_request.session_id,
            system_message=EDUCATIONAL_SYSTEM_PROMPT
        ).with_model("anthropic", "claude-sonnet-4-20250514")
        
        # Create user message for Claude
        user_message = UserMessage(text=chat_request.message)
        
        # Get response from Claude
        ai_response = await chat.send_message(user_message)
        
        # Store AI response
        tutor_message = ChatMessage(
            session_id=chat_request.session_id,
            message=ai_response,
            sender='tutor',
            subject=chat_request.subject
        )
        
        tutor_dict = prepare_for_mongo(tutor_message.dict())
        await db.chat_messages.insert_one(tutor_dict)
        
        return ChatResponse(response=ai_response, session_id=chat_request.session_id)
        
    except Exception as e:
        logging.error(f"Error in chat: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error processing chat: {str(e)}")

@api_router.get("/chat/{session_id}", response_model=List[ChatMessage])
async def get_chat_history(session_id: str):
    try:
        messages = await db.chat_messages.find(
            {"session_id": session_id}
        ).sort("timestamp", 1).to_list(1000)
        
        return [ChatMessage(**parse_from_mongo(msg)) for msg in messages]
    except Exception as e:
        logging.error(f"Error getting chat history: {str(e)}")
        raise HTTPException(status_code=500, detail="Error retrieving chat history")

# Quiz endpoints
@api_router.post("/quiz/generate", response_model=List[QuizQuestion])
async def generate_quiz(quiz_request: QuizRequest):
    try:
        # Create a specialized prompt for quiz generation
        quiz_prompt = f"""Generate {quiz_request.num_questions} multiple choice questions for {quiz_request.subject} on the topic of {quiz_request.topic} at {quiz_request.difficulty} difficulty level suitable for grades 6-12.

For each question, provide:
1. A clear, well-written question
2. 4 multiple choice options (A, B, C, D)
3. The correct answer (as a number 0-3 for A-D)
4. A brief explanation of why the answer is correct

Format your response as a JSON array where each question is an object with:
- "question": the question text
- "options": array of 4 answer choices
- "correct_answer": number (0-3) indicating the correct option
- "explanation": brief explanation of the correct answer

Make sure questions are age-appropriate and educational."""

        # Initialize chat for quiz generation
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"quiz_{uuid.uuid4()}",
            system_message="You are Ask Me Buddy's quiz generator. Generate clear, accurate multiple choice questions for students."
        ).with_model("anthropic", "claude-sonnet-4-20250514")
        
        user_message = UserMessage(text=quiz_prompt)
        response = await chat.send_message(user_message)
        
        # Parse the JSON response
        try:
            # Clean the response to extract JSON
            json_start = response.find('[')
            json_end = response.rfind(']') + 1
            json_str = response[json_start:json_end]
            
            quiz_data = json.loads(json_str)
            questions = []
            
            for q_data in quiz_data:
                question = QuizQuestion(
                    question=q_data['question'],
                    options=q_data['options'],
                    correct_answer=q_data['correct_answer'],
                    explanation=q_data['explanation'],
                    subject=quiz_request.subject,
                    difficulty=quiz_request.difficulty
                )
                questions.append(question)
                
                # Store in database
                await db.quiz_questions.insert_one(question.dict())
            
            return questions
            
        except json.JSONDecodeError as e:
            # Fallback: create a sample question if JSON parsing fails
            logging.error(f"JSON parsing error: {e}")
            sample_question = QuizQuestion(
                question=f"What is an important concept in {quiz_request.subject}?",
                options=["Option A", "Option B", "Option C", "Option D"],
                correct_answer=0,
                explanation="This is a sample question. Please try generating the quiz again.",
                subject=quiz_request.subject,
                difficulty=quiz_request.difficulty
            )
            return [sample_question]
            
    except Exception as e:
        logging.error(f"Error generating quiz: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error generating quiz: {str(e)}")

@api_router.post("/quiz/check", response_model=List[QuizResult])
async def check_quiz_answers(answers: List[QuizAnswer]):
    try:
        results = []
        for answer in answers:
            question = await db.quiz_questions.find_one({"id": answer.question_id})
            if question:
                is_correct = answer.selected_answer == question['correct_answer']
                result = QuizResult(
                    question_id=answer.question_id,
                    correct=is_correct,
                    correct_answer=question['correct_answer'],
                    explanation=question['explanation']
                )
                results.append(result)
        return results
    except Exception as e:
        logging.error(f"Error checking quiz answers: {str(e)}")
        raise HTTPException(status_code=500, detail="Error checking quiz answers")

# Basic endpoints
@api_router.get("/")
async def root():
    return {"message": "Ask Me Buddy AI Tutor API is running!"}

@api_router.get("/subjects")
async def get_subjects():
    return {
        "subjects": [
            "Mathematics",
            "Science",
            "English Language Arts",
            "Social Studies",
            "Biology",
            "Chemistry",
            "Physics",
            "History",
            "Geography",
            "Tamil Language Arts"
        ]
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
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