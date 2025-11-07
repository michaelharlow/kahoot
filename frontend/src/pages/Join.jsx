import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Use relative URLs in production, localhost in development
const API_URL = import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:8000');

function Join() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const handleJoin = async (e) => {
    e.preventDefault();
    
    if (!code.trim()) {
      setError('Please enter a code');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/quiz/${code.toUpperCase()}/exists`);
      const data = await response.json();
      
      if (data.exists) {
        navigate(`/client/${code.toUpperCase()}`);
      } else {
        setError('Quiz not found. Please check the code.');
      }
    } catch (error) {
      console.error('Error checking quiz:', error);
      setError('Failed to connect. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <h1 className="text-4xl font-bold text-center mb-6 text-primary">
          😈😈😈😈
        </h1>
        
        <form onSubmit={handleJoin}>
          <div className="mb-6">
            <label className="block text-gray-700 font-semibold mb-2">
              Enter Code
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setError('');
              }}
              className="w-full px-4 py-4 rounded-lg border-2 border-gray-300 focus:outline-none focus:border-primary text-center text-3xl font-bold tracking-widest uppercase"
              placeholder="ABC123"
              maxLength={6}
            />
            {error && (
              <p className="mt-2 text-red-500 text-sm">{error}</p>
            )}
          </div>

          <button
            type="submit"
            className="w-full bg-secondary hover:bg-red-600 text-white font-bold py-4 px-6 rounded-xl transition-colors text-lg"
          >
            Join
          </button>
        </form>
      </div>
    </div>
  );
}

export default Join;
