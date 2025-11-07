# Quiz App - Kahoot-like Web Application

A real-time interactive quiz application similar to Kahoot, built with FastAPI (Python) backend and React + TailwindCSS frontend. Perfect for hosting live quizzes where one device displays questions and results while participants vote from their phones.

## Features

- 🎯 **Host Mode**: Create quizzes, display questions, and see live voting results
- 📱 **Client Mode**: Join quizzes with a code and vote on answers
- ⚡ **Real-time Updates**: WebSocket-based live communication
- 🎨 **Beautiful UI**: Modern, responsive design with TailwindCSS
- ⏱️ **Countdown Timer**: 30-second timer for each question
- 📊 **Live Results**: See vote counts and percentages in real-time
- 🔢 **Simple Join Codes**: 6-character codes for easy access

## Tech Stack

### Backend
- **FastAPI**: Modern Python web framework
- **WebSockets**: Real-time bidirectional communication
- **Uvicorn**: ASGI server

### Frontend
- **React**: UI library
- **React Router**: Client-side routing
- **TailwindCSS**: Utility-first CSS framework
- **Vite**: Fast build tool and dev server

## Project Structure

```
my-kahoot/
├── backend/
│   ├── main.py              # FastAPI application with WebSocket support
│   ├── requirements.txt     # Python dependencies
│   └── .gitignore
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Home.jsx     # Landing page
│   │   │   ├── Host.jsx     # Quiz host interface
│   │   │   ├── Join.jsx     # Join quiz page
│   │   │   └── Client.jsx   # Participant voting interface
│   │   ├── App.jsx          # Main app component
│   │   ├── main.jsx         # Entry point
│   │   └── index.css        # Tailwind styles
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── .env.example
├── render.yaml              # Render deployment configuration
├── build.sh                 # Build script
└── README.md
```

## Local Development Setup

### Prerequisites
- Python 3.11+
- Node.js 18+
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Run the backend server:
```bash
python main.py
```

The backend will run on `http://localhost:8000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env.local` file (optional for local development):
```bash
cp .env.example .env.local
```

4. Run the development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

## How to Use

### Host a Quiz

1. Open the app and click "Host a Quiz"
2. Enter a quiz title and add questions with two answer options each
3. Click "Create Quiz" to generate a join code
4. Share the code with participants
5. Once participants join, click "Start Quiz" to begin
6. Each question shows live voting results with countdown timer
7. Click "Next Question" to move forward or "End Quiz" to finish

### Join a Quiz

1. Open the app on your phone/device
2. Click "Join a Quiz"
3. Enter the 6-character code provided by the host
4. Wait for the quiz to start
5. Vote by tapping A or B for each question
6. See confirmation after each vote

## Deployment to Render

This app is configured for **single-service deployment** on Render's free tier. The FastAPI backend builds and serves the React frontend as static files.

### Deploy Using Render Blueprint (Recommended)

1. Push your code to GitHub
2. Go to [Render Dashboard](https://dashboard.render.com/)
3. Click "New" → "Blueprint"
4. Connect your repository
5. Render will automatically detect the `render.yaml` and deploy the single service

The build process will:
- Install Python dependencies
- Build the React frontend
- FastAPI serves both the API and the built frontend

### Manual Deployment (Alternative)

1. Create a new **Web Service** on Render
2. Connect your GitHub repository
3. Configure the service:
   - **Name**: `kahoot-quiz-app`
   - **Environment**: `Python 3`
   - **Build Command**: 
     ```bash
     cd backend && pip install -r requirements.txt && cd ../frontend && npm install && npm run build
     ```
   - **Start Command**: 
     ```bash
     cd backend && python main.py
     ```
   - **Plan**: Free

That's it! Your app will be available at `https://your-app-name.onrender.com`

### How It Works

- The frontend is built into static files during deployment
- FastAPI serves the static files from `/frontend/dist`
- API endpoints (`/quiz/*`, `/ws/*`) are handled by FastAPI
- All other routes serve the React app (for client-side routing)
- WebSockets work automatically with the same domain

## Environment Variables

### Frontend (.env.local) - Development Only

```env
VITE_API_URL=http://localhost:8000       # Backend API URL
VITE_WS_URL=ws://localhost:8000          # WebSocket URL
```

**Note**: No environment variables needed for production! The app automatically uses relative URLs when built.

## API Endpoints

### REST API

- `GET /` - Health check
- `POST /quiz/create` - Create a new quiz session
- `GET /quiz/{code}/exists` - Check if a quiz exists
- `GET /quiz/sessions` - Get active sessions (debug)

### WebSocket Endpoints

- `WS /ws/host/{code}` - Host connection
- `WS /ws/participant/{code}` - Participant connection

## WebSocket Message Types

### Host Messages
- `connected` - Initial connection confirmation
- `participant_joined` - New participant joined
- `participant_left` - Participant disconnected
- `question_started` - Question initiated
- `vote_update` - Live vote count updates

### Participant Messages
- `connected` - Initial connection confirmation
- `new_question` - New question available
- `vote_recorded` - Vote confirmation
- `quiz_ended` - Quiz has ended

## Troubleshooting

### Backend won't start
### Backend won't start
- Ensure Python 3.11+ is installed
- Check that all dependencies are installed: `pip install -r requirements.txt`
- Verify port 8000 is not in use

### Frontend won't start
- Ensure Node.js 18+ is installed
- Delete `node_modules` and run `npm install` again
- Check that port 3000 is not in use

### WebSocket connection issues
- Verify backend is running
- In development, ensure you're using `ws://localhost:8000`
- In production on Render, WebSockets work automatically with the same domain
- Check browser console for connection errors

### Deployment issues on Render
- Ensure `render.yaml` is in the root directory
- Check build logs in Render dashboard for errors
- Make sure both `backend/` and `frontend/` directories exist
- Build process should complete without errors:
  - Python dependencies install
  - Node.js dependencies install
  - Frontend builds successfully
- If build fails, check Node.js and Python versions
- WebSockets work automatically - no special configuration needed!

### Static files not served in production
- Make sure `frontend/dist` folder exists after build
- Check that `backend/main.py` includes the static file serving code
- Verify the path to static files is correct

## Future Enhancements

- [ ] User authentication
- [ ] Quiz history and analytics
- [ ] Leaderboards and scoring
- [ ] Question types (multiple choice, true/false)
- [ ] Image support for questions
- [ ] Customizable timers
- [ ] Quiz templates
- [ ] Export results

## License

MIT License - feel free to use this project for your own purposes!

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
