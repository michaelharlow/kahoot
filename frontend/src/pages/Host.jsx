import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Confetti from '../components/Confetti';

// Use relative URLs in production, localhost in development
const API_URL = import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:8000');
const WS_URL = import.meta.env.PROD 
  ? `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}`
  : (import.meta.env.VITE_WS_URL || 'ws://localhost:8000');

function Host() {
  const navigate = useNavigate();
  const [step, setStep] = useState('waiting'); // waiting, question, reveal
  const quizTitle = 'Quick Quiz';
  
  // Hardcoded questions - answers are always Trump, Hitler, Kanye
  const [questions] = useState([
    { 
      id: 0, 
      text: '"You wouldn’t believe how bad these foreigners are. These aren’t people. These are animals"',
      correct_answer: 'A' 
    },
    { 
      id: 1, 
      text: '"The ultimate goal must definitely be the removal of the foreigners altogether"',
      correct_answer: 'B' 
    },
    { 
      id: 2, 
      text: '"We must care for the purity of [our] own blood by eliminating foreigners"',
      correct_answer: 'B' 
    },
    {
        id: 3,
        text: '" By defending myself against the foreigner, I am fighting for god"',
        correct_answer: 'B'
    },
    {
        id: 4,
        text: '"If I don’t get elected, it’s going to be a bloodbath for the whole country"',
        correct_answer: 'A'
    },
    {
        id: 5,
        text: '"some foreigners lurk waiting for the unsuspecting girl [...] stealing her from her people"',
        correct_answer: 'B'
    },
    {
        id: 6,
        text: '"Foreigners are poisoning the blood of our country."',
        correct_answer: 'A'
    },
    {
        id: 7,
        text: '"These foreigners are rapists and criminals."',
        correct_answer: 'A'
    },
    {
        id: 8,
        text: '“I’m a bit sleepy tonight but when I wake up I’m going death con 3 On JEWISH PEOPLE”',
        correct_answer: 'C'
    }
  ]);
  
  // Answers are always the same
  const answers = {
    A: 'Trump',
    B: 'Hitler', 
    C: 'Ye'
  };
  
  const [code, setCode] = useState('');
  const [participantCount, setParticipantCount] = useState(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [votes, setVotes] = useState({ A: 0, B: 0, C: 0 });
  const [confettiInstances, setConfettiInstances] = useState([]);
  
  const wsRef = useRef(null);

  // Auto-create quiz on component mount
  useEffect(() => {
    createQuiz();
    
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const createQuiz = async () => {
    try {
      const response = await fetch(`${API_URL}/quiz/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: quizTitle,
          questions: questions.map((q, idx) => ({
            id: idx,
            text: q.text,
            option_a: 'Trump',
            option_b: 'Hitler',
            option_c: 'Ye',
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
          
          // Trigger confetti based on which answer got a vote
          if (message.votes.A > votes.A) {
            const newInstance = { id: Date.now() + Math.random(), who: 'trump' };
            setConfettiInstances(prev => [...prev, newInstance]);
            setTimeout(() => {
              setConfettiInstances(prev => prev.filter(inst => inst.id !== newInstance.id));
            }, 6000);
          }
          if (message.votes.B > votes.B) {
            const newInstance = { id: Date.now() + Math.random(), who: 'hitler' };
            setConfettiInstances(prev => [...prev, newInstance]);
            setTimeout(() => {
              setConfettiInstances(prev => prev.filter(inst => inst.id !== newInstance.id));
            }, 6000);
          }
          if (message.votes.C > votes.C) {
            const newInstance = { id: Date.now() + Math.random(), who: 'ye' };
            setConfettiInstances(prev => [...prev, newInstance]);
            setTimeout(() => {
              setConfettiInstances(prev => prev.filter(inst => inst.id !== newInstance.id));
            }, 6000);
          }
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
      setVotes({ A: 0, B: 0, C: 0 });
      setStep('question');
    }
  };

  const revealAnswer = () => {
    // Disable voting on backend
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'lock_votes'
      }));
    }
    setStep('reveal');
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      const nextIndex = currentQuestionIndex + 1;
      setCurrentQuestionIndex(nextIndex);
      // Directly start the next question without going to waiting screen
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          type: 'start_question',
          question_index: nextIndex
        }));
        setVotes({ A: 0, B: 0, C: 0 });
        setStep('question');
      }
    } else {
      endQuiz();
    }
  };

  useEffect(() => {
    // Auto-start question only when moving to 'waiting' step after first question
    if (step === 'waiting' && currentQuestionIndex > 0) {
      // Just stay in waiting state, don't auto-start
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestionIndex]);

  const endQuiz = () => {
    if (wsRef.current) {
      wsRef.current.send(JSON.stringify({ type: 'end_quiz' }));
      wsRef.current.close();
    }
    navigate('/');
  };

  const currentQuestion = questions[currentQuestionIndex];
  const totalVotes = votes.A + votes.B + votes.C;
  const percentA = totalVotes > 0 ? Math.round((votes.A / totalVotes) * 100) : 0;
  const percentB = totalVotes > 0 ? Math.round((votes.B / totalVotes) * 100) : 0;
  const percentC = totalVotes > 0 ? Math.round((votes.C / totalVotes) * 100) : 0;

  return (
    <>
      {confettiInstances.map((instance) => (
        <Confetti key={instance.id} who={instance.who} />
      ))}
      <div className="min-h-screen flex items-center justify-center p-4">
      {step === 'waiting' && (
        <div className="p-12 max-w-2xl w-full text-center">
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

      {(step === 'question' || step === 'reveal') && currentQuestion && (
        <div className="p-8 max-w-6xl w-full">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-semibold text-gray-700">
              Question {currentQuestionIndex + 1} of {questions.length}
            </h2>
            {step === 'reveal' && (
              <h2 className="text-2xl font-semibold text-green-600">
                ✓ Correct Answer: {answers[currentQuestion.correct_answer]}
              </h2>
            )}
          </div>

          <h1 className="text-4xl font-bold mb-12 text-center text-primary">
            {currentQuestion.text}
          </h1>

          <div className="grid grid-cols-3 gap-6 mb-8">
            {/* Bar A - Trump */}
            <div className="flex flex-col items-center" style={{ opacity: step === 'reveal' && currentQuestion.correct_answer !== 'A' ? 0.5 : 1, transition: 'opacity 0.5s' }}>
              <div className="w-full flex flex-col justify-end items-center" style={{ height: '400px' }}>
                <div className="text-4xl font-bold text-gray-700 mb-2">{percentA}%</div>
                <div className="text-3xl font-bold text-gray-600 mb-2">{votes.A}</div>
                <div 
                  className="w-full bg-blue-500 rounded-t-2xl transition-all duration-500 flex items-end justify-center pb-4"
                  style={{ height: `${percentA}%`, minHeight: percentA > 0 ? '60px' : '0px' }}
                >
                </div>
              </div>
              <div className="mt-4 text-center">
                <p className="text-3xl font-bold text-gray-700">Trump</p>
              </div>
            </div>

            {/* Bar B - Hitler */}
            <div className="flex flex-col items-center" style={{ opacity: step === 'reveal' && currentQuestion.correct_answer !== 'B' ? 0.5 : 1, transition: 'opacity 0.5s' }}>
              <div className="w-full flex flex-col justify-end items-center" style={{ height: '400px' }}>
                <div className="text-4xl font-bold text-gray-700 mb-2">{percentB}%</div>
                <div className="text-3xl font-bold text-gray-600 mb-2">{votes.B}</div>
                <div 
                  className="w-full bg-red-500 rounded-t-2xl transition-all duration-500 flex items-end justify-center pb-4"
                  style={{ height: `${percentB}%`, minHeight: percentB > 0 ? '60px' : '0px' }}
                >
                </div>
              </div>
              <div className="mt-4 text-center">
                <p className="text-3xl font-bold text-gray-700">Hitler</p>
              </div>
            </div>

            {/* Bar C - Ye */}
            <div className="flex flex-col items-center" style={{ opacity: step === 'reveal' && currentQuestion.correct_answer !== 'C' ? 0.5 : 1, transition: 'opacity 0.5s' }}>
              <div className="w-full flex flex-col justify-end items-center" style={{ height: '400px' }}>
                <div className="text-4xl font-bold text-gray-700 mb-2">{percentC}%</div>
                <div className="text-3xl font-bold text-gray-600 mb-2">{votes.C}</div>
                <div 
                  className="w-full bg-green-500 rounded-t-2xl transition-all duration-500 flex items-end justify-center pb-4"
                  style={{ height: `${percentC}%`, minHeight: percentC > 0 ? '60px' : '0px' }}
                >
                </div>
              </div>
              <div className="mt-4 text-center">
                <p className="text-3xl font-bold text-gray-700">Ye</p>
              </div>
            </div>
          </div>

          <div className="text-center">
            {step === 'question' && (
              <button
                onClick={revealAnswer}
                className="bg-primary hover:bg-purple-700 text-white font-bold py-4 px-12 rounded-xl transition-colors text-xl"
              >
                Show Answer
              </button>
            )}
            {step === 'reveal' && (
              <button
                onClick={nextQuestion}
                className="bg-primary hover:bg-purple-700 text-white font-bold py-4 px-12 rounded-xl transition-colors text-xl"
              >
                {currentQuestionIndex < questions.length - 1 ? 'Next Question' : 'End Quiz'}
              </button>
            )}
          </div>
        </div>
      )}
      </div>
    </>
  );
}

export default Host;
