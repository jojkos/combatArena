import { useEffect, useRef } from "react";
import Phaser from "phaser";
import { gameConfig } from "./game/config";
import "@fontsource/inter";

function App() {
  const gameRef = useRef<Phaser.Game | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current && !gameRef.current) {
      gameRef.current = new Phaser.Game({
        ...gameConfig,
        parent: containerRef.current,
      });
    }

    return () => {
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  return (
    <div 
      style={{ 
        width: '100vw', 
        height: '100vh', 
        position: 'relative', 
        overflow: 'hidden',
        backgroundColor: '#1C1C1C',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <div 
        ref={containerRef} 
        id="game-container"
        style={{
          width: '100%',
          height: '100%',
          maxWidth: '1280px',
          maxHeight: '720px',
        }}
      />
    </div>
  );
}

export default App;
