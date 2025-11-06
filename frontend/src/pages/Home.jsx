import { useNavigate } from 'react-router-dom';

function Home() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full">
        <h1 className="text-5xl font-bold text-center mb-4 text-primary">
          Quiz App
        </h1>
        <p className="text-center text-gray-600 mb-8">
          Create or join an interactive quiz
        </p>
        
        <div className="space-y-4">
          <button
            onClick={() => navigate('/host')}
            className="w-full bg-primary hover:bg-purple-700 text-white font-bold py-4 px-6 rounded-xl transition-colors duration-200 text-lg"
          >
            Host a Quiz
          </button>
          
          <button
            onClick={() => navigate('/join')}
            className="w-full bg-secondary hover:bg-red-600 text-white font-bold py-4 px-6 rounded-xl transition-colors duration-200 text-lg"
          >
            Join a Quiz
          </button>
        </div>
      </div>
    </div>
  );
}

export default Home;
