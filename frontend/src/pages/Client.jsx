import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

// Use relative URLs in production, localhost in development
const WS_URL = import.meta.env.PROD 
  ? `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}`
  : (import.meta.env.VITE_WS_URL || 'ws://localhost:8000');

function Client() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('connecting'); // connecting, waiting, question, voted, ended
  const [quizTitle, setQuizTitle] = useState('');
  const [questionNumber, setQuestionNumber] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [votingLocked, setVotingLocked] = useState(false);
  
  const wsRef = useRef(null);

  useEffect(() => {
    // Connect to WebSocket
    const ws = new WebSocket(`${WS_URL}/ws/participant/${code}`);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('Participant connected');
    };

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      
      if (message.type === 'connected') {
        setQuizTitle(message.quiz_title);
        setStatus('waiting');
      } else if (message.type === 'new_question') {
        setQuestionNumber(message.question_number);
        setTotalQuestions(message.total_questions);
        setSelectedAnswer(null);
        setVotingLocked(false); // Unlock voting for new question
        setStatus('question');
      } else if (message.type === 'vote_recorded') {
        // Don't change status - allow vote switching
      } else if (message.type === 'voting_locked') {
        setVotingLocked(true); // Disable voting when answer is revealed
      } else if (message.type === 'quiz_ended') {
        setStatus('ended');
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      setStatus('error');
    };

    ws.onclose = () => {
      console.log('WebSocket closed');
    };

    return () => {
      if (ws) {
        ws.close();
      }
    };
  }, [code]);

  const vote = (answer) => {
    if (votingLocked) return; // Prevent voting when locked
    
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'vote',
        answer: answer
      }));
      setSelectedAnswer(answer);
      // Don't change status - stay on question screen to allow changing vote
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      {status === 'connecting' && (
        <div className="p-12 max-w-md w-full text-center">
          <div className="animate-pulse">
            <div className="text-4xl mb-4">⏳</div>
            <p className="text-xl text-gray-600">Connecting...</p>
          </div>
        </div>
      )}

      {status === 'waiting' && (
        <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-md w-full text-center">
          <h1 className="text-3xl font-bold mb-4 text-primary">{quizTitle}</h1>
          <div className="text-6xl mb-6">🎯</div>
          <p className="text-xl text-gray-600">
            Get ready!
          </p>
          <p className="text-lg text-gray-500 mt-2">
            Waiting for next question...
          </p>
        </div>
      )}

      {status === 'question' && (
        <div className="p-8 max-w-lg w-full">
          <div className="text-center mb-8">
            <p className="text-3xl font-bold text-primary mb-2">
              {questionNumber} of {totalQuestions}
            </p>
            {votingLocked && (
              <p className="text-xl text-gray-600 mt-4">
                🔒 Voting closed - waiting for next question
              </p>
            )}
          </div>

          <div className="space-y-4">
            <button
              onClick={() => vote('A')}
              disabled={votingLocked}
              className={`w-full font-bold py-24 px-6 rounded-2xl transition-all transform hover:scale-105 text-4xl ${
                votingLocked
                  ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                  : selectedAnswer === 'A' 
                    ? 'bg-blue-700 text-white ring-4 ring-blue-300' 
                    : 'bg-blue-500 hover:bg-blue-600 text-white'
              }`}
            >
              Trump
            </button>

            <button
              onClick={() => vote('B')}
              disabled={votingLocked}
              className={`w-full font-bold py-24 px-6 rounded-2xl transition-all transform hover:scale-105 text-4xl ${
                votingLocked
                  ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                  : selectedAnswer === 'B' 
                    ? 'bg-red-700 text-white ring-4 ring-red-300' 
                    : 'bg-red-500 hover:bg-red-600 text-white'
              }`}
            >
              Hitler
            </button>

            <button
              onClick={() => vote('C')}
              disabled={votingLocked}
              className={`w-full font-bold py-24 px-6 rounded-2xl transition-all transform hover:scale-105 text-4xl ${
                votingLocked
                  ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                  : selectedAnswer === 'C' 
                    ? 'bg-green-700 text-white ring-4 ring-green-300' 
                    : 'bg-green-500 hover:bg-green-600 text-white'
              }`}
            >
              Ye
            </button>
          </div>
        </div>
      )}

      {status === 'ended' && (
        <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-md w-full text-center">
          <div className="text-6xl mb-6">🎉</div>
          <h2 className="text-3xl font-bold mb-4 text-primary">
            Quiz Ended
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Thanks for playing!
          </p>
          <button
            onClick={() => navigate('/home')}
            className="bg-primary hover:bg-purple-700 text-white font-bold py-3 px-8 rounded-xl transition-colors"
          >
            Back to Home
          </button>
        </div>
      )}

      {status === 'error' && (
        <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-md w-full text-center">
          <div className="text-6xl mb-6">❌</div>
          <h2 className="text-3xl font-bold mb-4 text-red-600">
            Connection Error
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Unable to connect to quiz
          </p>
          <button
            onClick={() => navigate('/home')}
            className="bg-primary hover:bg-purple-700 text-white font-bold py-3 px-8 rounded-xl transition-colors"
          >
            Back to Home
          </button>
        </div>
      )}
    </div>
  );
}

export default Client;
