// frontend/src/App.jsx
import React from 'react';
import './App.css';
import DrawingCanvas from './Canvas';

function App() {
    return (
        <div className="App">
            <header className="App-header">
                <h1>🌀 Evolutionary Drawing App</h1>
                <p className="subtitle">
                    A "System Collapse" Hackathon Project • 
                    Strokes decay, evolve, and create emergent glitch art
                </p>
            </header>
            <main>
                <DrawingCanvas width={1000} height={700} />
            </main>
            <footer className="App-footer">
                <p>
                    Built with Go + React for the System Collapse Hackathon • 
                    <a href="https://systemcollapse.dev" target="_blank" rel="noopener noreferrer">
                        View Challenge Details
                    </a>
                </p>
                <p className="footnote">
                    Every stroke you draw will automatically evolve over time through 
                    controlled decay, jitter, color shifts, and fragmentation.
                </p>
            </footer>
        </div>
    );
}

export default App;