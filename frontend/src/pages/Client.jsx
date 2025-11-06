import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000';

function Client() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('connecting'); // connecting, waiting, question, voted, ended
  const [quizTitle, setQuizTitle] = useState('');
  const [questionNumber, setQuestionNumber] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  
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
        setStatus('question');
      } else if (message.type === 'vote_recorded') {
        setStatus('voted');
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
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'vote',
        answer: answer
      }));
      setSelectedAnswer(answer);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      {status === 'connecting' && (
        <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-md w-full text-center">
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
        <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-lg w-full">
          <div className="text-center mb-8">
            <p className="text-lg text-gray-600 mb-2">
              Question {questionNumber} of {totalQuestions}
            </p>
            <h2 className="text-2xl font-bold text-primary">
              Choose your answer:
            </h2>
          </div>

          <div className="space-y-4">
            <button
              onClick={() => vote('A')}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-12 px-6 rounded-2xl transition-all transform hover:scale-105 text-4xl"
            >
              A
            </button>

            <button
              onClick={() => vote('B')}
              className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-12 px-6 rounded-2xl transition-all transform hover:scale-105 text-4xl"
            >
              B
            </button>
          </div>
        </div>
      )}

      {status === 'voted' && (
        <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-md w-full text-center">
          <div className="text-6xl mb-6">✓</div>
          <h2 className="text-3xl font-bold mb-4 text-green-600">
            Vote Recorded!
          </h2>
          <p className="text-xl text-gray-600 mb-4">
            You voted for <span className="font-bold text-primary">{selectedAnswer}</span>
          </p>
          <p className="text-lg text-gray-500">
            Waiting for next question...
          </p>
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
            onClick={() => navigate('/')}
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
            onClick={() => navigate('/')}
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
