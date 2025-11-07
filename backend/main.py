from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Dict, List, Optional
import random
import string
import json
from datetime import datetime
from pathlib import Path
import os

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
    option_a: str  # Always "Trump"
    option_b: str  # Always "Hitler"
    option_c: str  # Always "Kanye"
    correct_answer: str  # "A", "B", or "C"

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
        self.votes: Dict[str, str] = {}  # user_id: answer ("A", "B", or "C")
        self.is_active = True
        self.question_start_time: Optional[datetime] = None
        self.voting_locked = False  # New flag to disable voting

# Store active quiz sessions
sessions: Dict[str, QuizSession] = {}  # code: QuizSession

def generate_code() -> str:
    """Generate a unique 6-character code"""
    while True:
        code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        if code not in sessions:
            return code

# REST API endpoints
# @app.get("/")
# async def root():
#     return {"message": "Quiz App API"}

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
                    session.voting_locked = False  # Unlock voting for new question
                    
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
                            "option_b": question.option_b,
                            "option_c": question.option_c
                        }
                    })
            
            elif data["type"] == "lock_votes":
                # Lock voting when revealing answer
                session.voting_locked = True
                # Notify all participants that voting is locked
                for participant_ws in session.participants.values():
                    try:
                        await participant_ws.send_json({"type": "voting_locked"})
                    except:
                        pass
            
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
                answer = data.get("answer")  # "A", "B", or "C"
                if answer in ["A", "B", "C"] and session.current_question_index >= 0 and not session.voting_locked:
                    session.votes[participant_id] = answer
                    
                    # Send vote confirmation
                    await websocket.send_json({
                        "type": "vote_recorded",
                        "answer": answer
                    })
                    
                    # Send updated vote counts to host
                    if session.host_ws:
                        vote_counts = {"A": 0, "B": 0, "C": 0}
                        for vote in session.votes.values():
                            if vote in vote_counts:
                                vote_counts[vote] += 1
                        
                        await session.host_ws.send_json({
                            "type": "vote_update",
                            "votes": vote_counts,
                            "total_participants": len(session.participants)
                        })
                elif session.voting_locked:
                    # Send message that voting is locked
                    await websocket.send_json({
                        "type": "voting_locked",
                        "message": "Voting is closed for this question"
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

# Serve React static files
# Check if the built frontend exists
static_path = Path(__file__).parent.parent / "frontend" / "dist"

if static_path.exists():
    # Mount static assets (CSS, JS, images, etc.)
    app.mount("/assets", StaticFiles(directory=str(static_path / "assets")), name="assets")
    
    # Serve static files from root of dist (like images from public folder)
    @app.get("/ye-face.png")
    async def serve_kanye_image():
        """Serve the Kanye image"""
        image_path = static_path / "ye-face.png"
        if image_path.exists():
            return FileResponse(str(image_path))
        raise HTTPException(status_code=404)
    
    @app.get("/trump-face.png")
    async def serve_trump_image():
        """Serve the Trump image"""
        image_path = static_path / "trump-face.png"
        if image_path.exists():
            return FileResponse(str(image_path))
        raise HTTPException(status_code=404)

    @app.get("/hitler-face.png")
    async def serve_hitler_image():
        """Serve the Hitler image"""
        image_path = static_path / "hitler-face.png"
        if image_path.exists():
            return FileResponse(str(image_path))
        raise HTTPException(status_code=404)

    @app.get("/{full_path:path}")
    async def serve_react_app(full_path: str):
        """Serve the React app for all non-API/WebSocket routes"""
        # Don't serve React app for API or WebSocket routes
        if full_path.startswith("api/") or full_path.startswith("ws/") or full_path.startswith("quiz/"):
            raise HTTPException(status_code=404)
        
        # Serve index.html for all other routes (React Router handles client-side routing)
        index_file = static_path / "index.html"
        if index_file.exists():
            return FileResponse(str(index_file))
        raise HTTPException(status_code=404)

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
