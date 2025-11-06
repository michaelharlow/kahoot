from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, List, Optional
import random
import string
import json
from datetime import datetime

app = FastAPI()

# CORS middleware for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Update this in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Data models
class Question(BaseModel):
    id: int
    text: str
    option_a: str
    option_b: str
    correct_answer: str  # "A" or "B"

class Quiz(BaseModel):
    title: str
    questions: List[Question]

class QuizSession:
    def __init__(self, code: str, quiz: Quiz):
        self.code = code
        self.quiz = quiz
        self.participants: Dict[str, WebSocket] = {}  # user_id: websocket
        self.host_ws: Optional[WebSocket] = None
        self.current_question_index = -1
        self.votes: Dict[str, str] = {}  # user_id: answer ("A" or "B")
        self.is_active = True
        self.question_start_time: Optional[datetime] = None

# Store active quiz sessions
sessions: Dict[str, QuizSession] = {}  # code: QuizSession

def generate_code() -> str:
    """Generate a unique 6-character code"""
    while True:
        code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        if code not in sessions:
            return code

# REST API endpoints
@app.get("/")
async def root():
    return {"message": "Quiz App API"}

@app.post("/quiz/create")
async def create_quiz(quiz: Quiz):
    """Create a new quiz session and return the join code"""
    code = generate_code()
    session = QuizSession(code, quiz)
    sessions[code] = session
    return {"code": code, "message": "Quiz created successfully"}

@app.get("/quiz/{code}/exists")
async def check_quiz_exists(code: str):
    """Check if a quiz session exists"""
    exists = code in sessions and sessions[code].is_active
    return {"exists": exists}

@app.get("/quiz/sessions")
async def get_active_sessions():
    """Get all active quiz sessions (for debugging)"""
    return {
        "sessions": [
            {"code": code, "participants": len(session.participants)}
            for code, session in sessions.items()
            if session.is_active
        ]
    }

# WebSocket endpoint for host
@app.websocket("/ws/host/{code}")
async def host_websocket(websocket: WebSocket, code: str):
    if code not in sessions:
        await websocket.close(code=4004)
        return
    
    session = sessions[code]
    await websocket.accept()
    session.host_ws = websocket
    
    try:
        # Send initial state
        await websocket.send_json({
            "type": "connected",
            "code": code,
            "quiz_title": session.quiz.title,
            "total_questions": len(session.quiz.questions)
        })
        
        while True:
            data = await websocket.receive_json()
            
            if data["type"] == "start_question":
                question_index = data.get("question_index", 0)
                if 0 <= question_index < len(session.quiz.questions):
                    session.current_question_index = question_index
                    session.votes.clear()
                    session.question_start_time = datetime.now()
                    
                    question = session.quiz.questions[question_index]
                    
                    # Notify all participants about new question
                    for participant_ws in session.participants.values():
                        try:
                            await participant_ws.send_json({
                                "type": "new_question",
                                "question_number": question_index + 1,
                                "total_questions": len(session.quiz.questions)
                            })
                        except:
                            pass
                    
                    # Send question details to host
                    await websocket.send_json({
                        "type": "question_started",
                        "question": {
                            "index": question_index,
                            "text": question.text,
                            "option_a": question.option_a,
                            "option_b": question.option_b
                        }
                    })
            
            elif data["type"] == "end_quiz":
                session.is_active = False
                # Notify all participants
                for participant_ws in session.participants.values():
                    try:
                        await participant_ws.send_json({"type": "quiz_ended"})
                    except:
                        pass
                break
    
    except WebSocketDisconnect:
        session.is_active = False
    finally:
        session.host_ws = None

# WebSocket endpoint for participants
@app.websocket("/ws/participant/{code}")
async def participant_websocket(websocket: WebSocket, code: str):
    if code not in sessions:
        await websocket.close(code=4004)
        return
    
    session = sessions[code]
    if not session.is_active:
        await websocket.close(code=4003)
        return
    
    await websocket.accept()
    
    # Generate participant ID
    participant_id = ''.join(random.choices(string.ascii_lowercase + string.digits, k=8))
    session.participants[participant_id] = websocket
    
    try:
        # Notify host about new participant
        if session.host_ws:
            await session.host_ws.send_json({
                "type": "participant_joined",
                "participant_count": len(session.participants)
            })
        
        # Send connection confirmation
        await websocket.send_json({
            "type": "connected",
            "participant_id": participant_id,
            "quiz_title": session.quiz.title
        })
        
        while True:
            data = await websocket.receive_json()
            
            if data["type"] == "vote":
                answer = data.get("answer")  # "A" or "B"
                if answer in ["A", "B"] and session.current_question_index >= 0:
                    session.votes[participant_id] = answer
                    
                    # Send vote confirmation
                    await websocket.send_json({
                        "type": "vote_recorded",
                        "answer": answer
                    })
                    
                    # Send updated vote counts to host
                    if session.host_ws:
                        vote_counts = {"A": 0, "B": 0}
                        for vote in session.votes.values():
                            vote_counts[vote] += 1
                        
                        await session.host_ws.send_json({
                            "type": "vote_update",
                            "votes": vote_counts,
                            "total_participants": len(session.participants)
                        })
    
    except WebSocketDisconnect:
        pass
    finally:
        # Remove participant
        if participant_id in session.participants:
            del session.participants[participant_id]
        
        # Notify host
        if session.host_ws:
            try:
                await session.host_ws.send_json({
                    "type": "participant_left",
                    "participant_count": len(session.participants)
                })
            except:
                pass

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
