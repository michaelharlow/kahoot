import { useEffect, useState } from 'react';

const Confetti = ({ who }) => {
  const [confettiPieces, setConfettiPieces] = useState([]);
  const [isVisible, setIsVisible] = useState(true);
  let imagePath = '/ye-face.png';

  useEffect(() => {
    // Generate 30 confetti pieces on mount
    const pieces = Array.from({ length: 30 }, (_, i) => ({
      id: `${Date.now()}-${i}`,
      left: Math.random() * 100,
      animationDuration: 2 + Math.random() * 3,
      size: 30 + Math.random() * 40,
      rotation: Math.random() * 360,
      delay: Math.random() * 0.5
    }));
    
    setConfettiPieces(pieces);
    
    // Calculate max animation time and hide after
    const maxDuration = Math.max(...pieces.map(p => p.animationDuration + p.delay));
    setTimeout(() => {
      setIsVisible(false);
    }, (maxDuration + 1) * 1000);
  }, []);

  if (!isVisible) return null;

  if (who) {
    switch (who.toLowerCase()) {
            case 'ye':
                imagePath = '/ye-face.png';
                break;
            case 'trump':
                imagePath = '/trump-face.png';
                break;
            case 'hitler':
                imagePath = '/hitler-face.png';
                break;
            default:
                imagePath = '/ye-face.png';
    }
  }
  
  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {confettiPieces.map((piece) => (
        <div
          key={piece.id}
          className="absolute animate-fall"
          style={{
            left: `${piece.left}%`,
            top: '-100px',
            animationDuration: `${piece.animationDuration}s`,
            animationDelay: `${piece.delay}s`,
            width: `${piece.size}px`,
            height: `${piece.size}px`,
            transform: `rotate(${piece.rotation}deg)`,
          }}
        >
          <img 
            src={imagePath} 
            alt="Confetti" 
            className="w-full h-full object-cover rounded-full animate-spin-slow"
          />
        </div>
      ))}
    </div>
  );
};

export default Confetti;
