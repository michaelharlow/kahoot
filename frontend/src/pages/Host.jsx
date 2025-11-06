import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000';

function Host() {
  const navigate = useNavigate();
  const [step, setStep] = useState('setup'); // setup, waiting, question, results
  const [quizTitle, setQuizTitle] = useState('My Quiz');
  const [questions, setQuestions] = useState([
    { id: 1, text: '', option_a: '', option_b: '', correct_answer: 'A' }
  ]);
  const [code, setCode] = useState('');
  const [participantCount, setParticipantCount] = useState(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [votes, setVotes] = useState({ A: 0, B: 0 });
  const [countdown, setCountdown] = useState(30);
  const [isCountdownActive, setIsCountdownActive] = useState(false);
  
  const wsRef = useRef(null);
  const countdownIntervalRef = useRef(null);

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isCountdownActive && countdown > 0) {
      countdownIntervalRef.current = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            setIsCountdownActive(false);
            clearInterval(countdownIntervalRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    
    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
    };
  }, [isCountdownActive, countdown]);

  const addQuestion = () => {
    const newId = questions.length + 1;
    setQuestions([...questions, { 
      id: newId, 
      text: '', 
      option_a: '', 
      option_b: '', 
      correct_answer: 'A' 
    }]);
  };

  const updateQuestion = (id, field, value) => {
    setQuestions(questions.map(q => 
      q.id === id ? { ...q, [field]: value } : q
    ));
  };

  const removeQuestion = (id) => {
    if (questions.length > 1) {
      setQuestions(questions.filter(q => q.id !== id));
    }
  };

  const createQuiz = async () => {
    if (!quizTitle.trim() || questions.some(q => !q.text.trim() || !q.option_a.trim() || !q.option_b.trim())) {
      alert('Please fill in all fields');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/quiz/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: quizTitle,
          questions: questions.map((q, idx) => ({
            id: idx,
            text: q.text,
            option_a: q.option_a,
            option_b: q.option_b,
            correct_answer: q.correct_answer
          }))
        })
      });

      const data = await response.json();
      setCode(data.code);
      
      // Connect to WebSocket
      const ws = new WebSocket(`${WS_URL}/ws/host/${data.code}`);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('Host connected');
      };

      ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        
        if (message.type === 'connected') {
          setStep('waiting');
        } else if (message.type === 'participant_joined' || message.type === 'participant_left') {
          setParticipantCount(message.participant_count);
        } else if (message.type === 'question_started') {
          setStep('question');
        } else if (message.type === 'vote_update') {
          setVotes(message.votes);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      ws.onclose = () => {
        console.log('WebSocket closed');
      };

    } catch (error) {
      console.error('Error creating quiz:', error);
      alert('Failed to create quiz');
    }
  };

  const startQuestion = () => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'start_question',
        question_index: currentQuestionIndex
      }));
      setVotes({ A: 0, B: 0 });
      setCountdown(30);
      setIsCountdownActive(true);
    }
  };

  const nextQuestion = () => {
    setIsCountdownActive(false);
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setStep('waiting');
    } else {
      endQuiz();
    }
  };

  const endQuiz = () => {
    if (wsRef.current) {
      wsRef.current.send(JSON.stringify({ type: 'end_quiz' }));
      wsRef.current.close();
    }
    navigate('/');
  };

  const currentQuestion = questions[currentQuestionIndex];
  const totalVotes = votes.A + votes.B;
  const percentA = totalVotes > 0 ? Math.round((votes.A / totalVotes) * 100) : 0;
  const percentB = totalVotes > 0 ? Math.round((votes.B / totalVotes) * 100) : 0;

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      {step === 'setup' && (
        <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-4xl w-full">
          <h1 className="text-4xl font-bold text-center mb-6 text-primary">
            Create Your Quiz
          </h1>
          
          <div className="mb-6">
            <label className="block text-gray-700 font-semibold mb-2">
              Quiz Title
            </label>
            <input
              type="text"
              value={quizTitle}
              onChange={(e) => setQuizTitle(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Enter quiz title"
            />
          </div>

          <div className="space-y-4 mb-6 max-h-96 overflow-y-auto">
            {questions.map((q, index) => (
              <div key={q.id} className="bg-gray-50 p-4 rounded-lg">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-semibold text-lg">Question {index + 1}</h3>
                  {questions.length > 1 && (
                    <button
                      onClick={() => removeQuestion(q.id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      ✕
                    </button>
                  )}
                </div>
                
                <input
                  type="text"
                  value={q.text}
                  onChange={(e) => updateQuestion(q.id, 'text', e.target.value)}
                  className="w-full px-3 py-2 rounded border mb-3 focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Question text"
                />
                
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={q.option_a}
                    onChange={(e) => updateQuestion(q.id, 'option_a', e.target.value)}
                    className="px-3 py-2 rounded border focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Option A"
                  />
                  <input
                    type="text"
                    value={q.option_b}
                    onChange={(e) => updateQuestion(q.id, 'option_b', e.target.value)}
                    className="px-3 py-2 rounded border focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Option B"
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={addQuestion}
            className="w-full mb-4 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-3 px-6 rounded-lg transition-colors"
          >
            + Add Question
          </button>

          <button
            onClick={createQuiz}
            className="w-full bg-primary hover:bg-purple-700 text-white font-bold py-4 px-6 rounded-xl transition-colors text-lg"
          >
            Create Quiz
          </button>
        </div>
      )}

      {step === 'waiting' && (
        <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-2xl w-full text-center">
          <h1 className="text-5xl font-bold mb-4 text-primary">Join Code</h1>
          <div className="text-8xl font-bold text-secondary mb-8 tracking-widest">
            {code}
          </div>
          <p className="text-2xl mb-8 text-gray-600">
            {participantCount} {participantCount === 1 ? 'player' : 'players'} connected
          </p>
          
          {currentQuestionIndex < questions.length && (
            <button
              onClick={startQuestion}
              className="bg-primary hover:bg-purple-700 text-white font-bold py-4 px-8 rounded-xl transition-colors text-xl"
            >
              {currentQuestionIndex === 0 ? 'Start Quiz' : `Start Question ${currentQuestionIndex + 1}`}
            </button>
          )}
        </div>
      )}

      {step === 'question' && currentQuestion && (
        <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-6xl w-full">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-semibold text-gray-700">
              Question {currentQuestionIndex + 1} of {questions.length}
            </h2>
            <div className={`text-4xl font-bold ${countdown <= 5 ? 'text-red-500' : 'text-primary'}`}>
              {countdown}s
            </div>
          </div>

          <h1 className="text-4xl font-bold mb-12 text-center text-primary">
            {currentQuestion.text}
          </h1>

          <div className="grid grid-cols-2 gap-8 mb-8">
            <div className="bg-blue-500 rounded-2xl p-8 text-white">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-3xl font-bold">A</h3>
                <span className="text-5xl font-bold">{votes.A}</span>
              </div>
              <p className="text-2xl mb-4">{currentQuestion.option_a}</p>
              <div className="bg-white bg-opacity-30 rounded-full h-4 overflow-hidden">
                <div 
                  className="bg-white h-full transition-all duration-500"
                  style={{ width: `${percentA}%` }}
                ></div>
              </div>
              <p className="text-right mt-2 text-xl">{percentA}%</p>
            </div>

            <div className="bg-red-500 rounded-2xl p-8 text-white">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-3xl font-bold">B</h3>
                <span className="text-5xl font-bold">{votes.B}</span>
              </div>
              <p className="text-2xl mb-4">{currentQuestion.option_b}</p>
              <div className="bg-white bg-opacity-30 rounded-full h-4 overflow-hidden">
                <div 
                  className="bg-white h-full transition-all duration-500"
                  style={{ width: `${percentB}%` }}
                ></div>
              </div>
              <p className="text-right mt-2 text-xl">{percentB}%</p>
            </div>
          </div>

          <div className="text-center">
            <button
              onClick={nextQuestion}
              className="bg-primary hover:bg-purple-700 text-white font-bold py-4 px-12 rounded-xl transition-colors text-xl"
            >
              {currentQuestionIndex < questions.length - 1 ? 'Next Question' : 'End Quiz'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Host;
