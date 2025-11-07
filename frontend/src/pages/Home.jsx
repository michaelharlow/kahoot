import { useNavigate } from 'react-router-dom';

function Home() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="max-w-6xl w-full flex flex-col items-center">
                <h1 className="text-9xl font-extrabold text-center text-primary">
                    WHO SAID THAT
                </h1>

                <div className="flex justify-center mb-8">
                    {/* each face should animate growing and shrinking */}
                    <img src="/ye-face.png" alt="Ye" className="h-96 -rotate-[22deg] bounce-slow"/>
                    <img src="/trump-face.png" alt="Trump" className="h-[28rem] bounce-medium" />
                    <img src="/hitler-face.png" alt="Hitler" className="h-96 rotate-[22deg] bounce-fast" />
                </div>

                <div className="space-y-4">
                    <button
                        onClick={() => navigate('/host')}
                        className="w-full max-w-lg bg-secondary hover:bg-red-600 text-white font-bold py-4 px-6 rounded-xl transition-colors duration-200 text-lg"
                    >
                        Start the Game 😈
                    </button>
                </div>
            </div>
        </div>
    );
}

export default Home;
