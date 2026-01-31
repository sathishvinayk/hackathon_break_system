// frontend/src/Canvas.jsx
import React, { useRef, useEffect, useState } from 'react';
import { Stage, Layer, Line, Text, Circle } from 'react-konva';
import { drawingAPI } from './api';
import { audioManager } from './audio';

const DrawingCanvas = ({ width = 1000, height = 700 }) => {
    const [strokes, setStrokes] = useState([]);
    const [currentStroke, setCurrentStroke] = useState(null);
    const [color, setColor] = useState('#3B82F6');
    const [brushSize, setBrushSize] = useState(5);
    const [isDrawing, setIsDrawing] = useState(false);
    const [version, setVersion] = useState(1);
    const [glitchActive, setGlitchActive] = useState(false);
    const [particles, setParticles] = useState([]);
    const [timeAlive, setTimeAlive] = useState(0);
    const [glitchNotification, setGlitchNotification] = useState('');
    const [activeGlitch, setActiveGlitch] = useState('');
    const [decaySpeed, setDecaySpeed] = useState(1.0);
    const [chaosLevel, setChaosLevel] = useState(5);
    const [autoEvolve, setAutoEvolve] = useState(true);
    
    const stageRef = useRef(null);

    // Fetch initial drawing state
    useEffect(() => {
        fetchDrawing();
        
        // Poll for updates every 3 seconds
        const interval = setInterval(fetchDrawing, 3000);
        return () => clearInterval(interval);
    }, []);

    // Timer for automatic events
    useEffect(() => {
        const timer = setInterval(() => {
            setTimeAlive(prev => prev + 1);
            
            // Auto-evolve every 60 seconds if enabled
            if (autoEvolve && timeAlive % 60 === 0 && strokes.length > 0) {
                handleEvolve();
            }
            
            // Random glitch events (2% chance every second)
            if (Math.random() < 0.02 && strokes.length > 2) {
                triggerVisualGlitch();
            }
            
        }, 1000);
        
        return () => clearInterval(timer);
    }, [timeAlive, strokes, autoEvolve]);

    // Update particles
    useEffect(() => {
        const particleInterval = setInterval(() => {
            setParticles(prev => 
                prev
                    .map(p => ({
                        ...p,
                        x: p.x + p.velocity.x,
                        y: p.y + p.velocity.y,
                        life: p.life - 0.02,
                        size: p.size * 0.98
                    }))
                    .filter(p => p.life > 0 && p.size > 0.1)
            );
        }, 50);
        
        return () => clearInterval(particleInterval);
    }, []);

    const fetchDrawing = async () => {
        try {
            const response = await drawingAPI.getDrawing();
            setStrokes(response.data.strokes);
            setVersion(response.data.version);
        } catch (error) {
            console.error('Failed to fetch drawing:', error);
        }
    };

    const handleMouseDown = (e) => {
        const pos = e.target.getStage().getPointerPosition();
        setIsDrawing(true);
        
        const newStroke = {
            points: [pos.x, pos.y],
            color: color,
            width: brushSize,
        };
        
        setCurrentStroke(newStroke);
    };

    const handleMouseMove = (e) => {
        if (!isDrawing || !currentStroke) return;
        
        const pos = e.target.getStage().getPointerPosition();
        const updatedStroke = {
            ...currentStroke,
            points: [...currentStroke.points, pos.x, pos.y],
        };
        
        setCurrentStroke(updatedStroke);
    };

    const handleMouseUp = async () => {
        if (!isDrawing || !currentStroke) return;
        
        setIsDrawing(false);
        
        // Ensure we have at least 2 points
        if (currentStroke.points.length >= 4) {
            try {
                // Convert points array to {x, y} objects for backend
                const points = [];
                for (let i = 0; i < currentStroke.points.length; i += 2) {
                    points.push({
                        x: currentStroke.points[i],
                        y: currentStroke.points[i + 1],
                    });
                }
                
                const strokeData = {
                    points: points,
                    color: currentStroke.color,
                    width: currentStroke.width,
                };
                
                await drawingAPI.addStroke(strokeData);
                await fetchDrawing(); // Refresh with new stroke
                
                // Play drawing sound
                audioManager?.playDrawSound?.();
            } catch (error) {
                console.error('Failed to save stroke:', error);
            }
        }
        
        setCurrentStroke(null);
    };

    const handleEvolve = async () => {
        try {
            console.log("Evolving drawing...");
            const response = await drawingAPI.evolveDrawing();
            
            // Force update with new data
            setStrokes([...response.data.strokes]);
            setVersion(response.data.version);
            
            console.log("Evolution complete. New strokes:", response.data.strokes.length);
            
            // Play evolve sound
            const avgDecay = strokes.reduce((sum, s) => sum + (s.decay || 0), 0) / Math.max(strokes.length, 1);
            audioManager?.playEvolveSound?.(avgDecay);
            
            // Show visual feedback
            const evolveBtn = document.querySelector('.evolve-btn');
            if (evolveBtn) {
                evolveBtn.innerHTML = '✅ Evolved!';
                evolveBtn.style.background = 'linear-gradient(135deg, #10B981, #059669)';
                setTimeout(() => {
                    evolveBtn.innerHTML = '🔁 Evolve Now';
                    evolveBtn.style.background = 'linear-gradient(135deg, #8b5cf6, #3b82f6)';
                }, 1000);
            }
        } catch (error) {
            console.error('Failed to evolve drawing:', error);
        }
    };

    const handleReset = async () => {
        if (window.confirm('Are you sure you want to reset the drawing? All strokes will be lost.')) {
            try {
                await drawingAPI.resetDrawing();
                await fetchDrawing();
                
                // Clear particles
                setParticles([]);
                
                // Play reset sound
                audioManager?.playResetSound?.();
            } catch (error) {
                console.error('Failed to reset drawing:', error);
            }
        }
    };

    const triggerVisualGlitch = (glitchType = 'random') => {
        const glitchTypes = {
            mirror: { text: '🔮 MIRROR GLITCH!', color: '#8B5CF6' },
            pixelate: { text: '🧱 PIXELATION!', color: '#3B82F6' },
            gravity: { text: '⬇️ GRAVITY SHIFT!', color: '#10B981' },
            invert: { text: '🎨 COLOR INVERT!', color: '#EF4444' },
            random: { text: '⚡ RANDOM GLITCH!', color: '#F59E0B' }
        };
        
        const glitch = glitchTypes[glitchType] || glitchTypes.random;
        
        setGlitchNotification(glitch.text);
        setActiveGlitch(glitchType);
        setGlitchActive(true);
        
        // Create particle explosion matching glitch type
        const particleCount = glitchType === 'pixelate' ? 100 : 50;
        const newParticles = [];
        
        for (let i = 0; i < particleCount; i++) {
            newParticles.push({
                id: `glitch-particle-${Date.now()}-${i}`,
                x: Math.random() * width,
                y: Math.random() * height,
                color: glitch.color,
                size: glitchType === 'pixelate' ? 8 : Math.random() * 5 + 2,
                velocity: {
                    x: (Math.random() - 0.5) * (glitchType === 'gravity' ? 15 : 10),
                    y: (Math.random() - 0.5) * (glitchType === 'gravity' ? 15 : 10)
                },
                life: 1.0
            });
        }
        setParticles(prev => [...prev, ...newParticles]);
        
        // Screen shake
        const canvasContainer = document.querySelector('.canvas-container');
        if (canvasContainer) {
            canvasContainer.style.animation = 'shake 0.5s';
            
            // Special animation for pixelation
            if (glitchType === 'pixelate') {
                canvasContainer.style.filter = 'blur(1px)';
                setTimeout(() => {
                    canvasContainer.style.filter = '';
                }, 300);
            }
            
            setTimeout(() => {
                canvasContainer.style.animation = '';
            }, 500);
        }
        
        // Play glitch sound
        audioManager?.playGlitchSound?.();
        
        // Clear notification after 2 seconds
        setTimeout(() => {
            setGlitchNotification('');
            setActiveGlitch('');
            setGlitchActive(false);
        }, 2000);
    };

    const handleSpecialEvolve = async (effect) => {
        try {
            const response = await fetch('http://localhost:8080/api/drawing/special-evolve', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ effect, intensity: chaosLevel / 10 }),
            });
            
            if (!response.ok) throw new Error('Special evolution failed');
            
            const data = await response.json();
            setStrokes([...data.strokes]);
            setVersion(data.version);
            
            // Trigger corresponding visual effect
            triggerVisualGlitch(effect);
            
        } catch (error) {
            console.error('Special evolution failed:', error);
        }
    };

    const testGlitch = async (type) => {
        try {
            const response = await fetch('http://localhost:8080/api/drawing/test-glitch', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ type }),
            });
            
            if (!response.ok) throw new Error('Test glitch failed');
            
            await fetchDrawing();
            triggerVisualGlitch(type);
            
        } catch (error) {
            console.error('Test glitch failed:', error);
        }
    };

    const getDecayColor = (originalColor, decay) => {
        if (decay > 0.8) return '#6B7280'; // Gray
        if (decay > 0.6) return '#3B82F6'; // Blue
        if (decay > 0.4) return '#8B5CF6'; // Purple
        if (decay > 0.2) return '#A855F7'; // Light Purple
        return originalColor;
    };

    const getGlitchColor = () => {
        const glitchColors = ['#FF00FF', '#00FFFF', '#FFFF00', '#FF0000', '#00FF00', '#FF6B6B', '#4ECDC4'];
        return glitchColors[Math.floor(Math.random() * glitchColors.length)];
    };

    // Render a stroke with decay effects
    const renderStroke = (stroke, index) => {
        if (!stroke.points || stroke.points.length === 0) return null;
        
        // Convert points to flat array for Konva
        const points = [];
        stroke.points.forEach(point => {
            points.push(point.x, point.y);
        });

        const decay = stroke.decay || 0;
        
        // Dynamic visual properties based on decay
        const getStrokeProps = () => {
            const baseProps = {
                points,
                strokeWidth: Math.max(0.5, (stroke.width || 5) * (1 - decay * 0.5)),
                tension: 0.5 - decay * 0.4,
                lineCap: 'round',
                lineJoin: 'round',
                opacity: 1 - decay * 0.7,
            };
            
            // Phase 1: Early decay - subtle glow
            if (decay < 0.3) {
                return {
                    ...baseProps,
                    stroke: stroke.color,
                    shadowBlur: 5,
                    shadowColor: stroke.color,
                    shadowOpacity: 0.3,
                };
            }
            
            // Phase 2: Medium decay - dashed + glow
            else if (decay < 0.7) {
                return {
                    ...baseProps,
                    stroke: getDecayColor(stroke.color, decay),
                    dash: [8, 4],
                    dashOffset: Date.now() / 100,
                    shadowBlur: 10,
                    shadowColor: '#FF00FF',
                    shadowOpacity: 0.5,
                };
            }
            
            // Phase 3: Heavy decay - chaotic
            else {
                return {
                    ...baseProps,
                    stroke: getGlitchColor(),
                    dash: [3, 7, 10, 7],
                    dashOffset: Date.now() / 50,
                    shadowBlur: 15,
                    shadowColor: '#00FFFF',
                    shadowOpacity: 0.7,
                    strokeWidth: baseProps.strokeWidth * (0.5 + Math.sin(Date.now() / 200) * 0.5),
                };
            }
        };
        
        const props = getStrokeProps();
        
        return (
            <React.Fragment key={stroke.id || `stroke-${index}`}>
                <Line {...props} />
                
                {/* Add sparkles for highly decayed strokes */}
                {decay > 0.8 && Math.random() < 0.3 && points.length >= 4 && (
                    <Circle
                        x={points[points.length - 4] || points[0] || 0}
                        y={points[points.length - 3] || points[1] || 0}
                        radius={2}
                        fill="#FFFFFF"
                        opacity={0.8}
                    />
                )}
            </React.Fragment>
        );
    };

    // Render particles
    const renderParticles = () => {
        return particles.map(p => (
            <Circle
                key={p.id}
                x={p.x}
                y={p.y}
                radius={p.size}
                fill={p.color}
                opacity={p.life}
            />
        ));
    };

    // Calculate statistics
    const totalStrokes = strokes.length;
    const avgDecay = strokes.length > 0 
        ? (strokes.reduce((sum, s) => sum + (s.decay || 0), 0) / strokes.length).toFixed(2)
        : '0.00';
    const decayedStrokes = strokes.filter(s => (s.decay || 0) > 0.7).length;

    return (
        <div className="drawing-app">
            {/* Glitch Notification */}
            {glitchNotification && (
                <div className={`glitch-notification ${glitchNotification ? 'active' : ''}`}>
                    {glitchNotification}
                </div>
            )}
            
            <div className="controls">
                <div className="basic-controls">
                    <div className="color-picker">
                        <span>Brush Color:</span>
                        <input
                            type="color"
                            value={color}
                            onChange={(e) => setColor(e.target.value)}
                        />
                        <div className="color-samples">
                            {['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'].map((c) => (
                                <button
                                    key={c}
                                    className="color-sample"
                                    style={{ backgroundColor: c }}
                                    onClick={() => setColor(c)}
                                />
                            ))}
                        </div>
                    </div>
                    
                    <div className="brush-controls">
                        <span>Brush Size: {brushSize}px</span>
                        <input
                            type="range"
                            min="1"
                            max="20"
                            value={brushSize}
                            onChange={(e) => setBrushSize(parseInt(e.target.value))}
                        />
                    </div>
                </div>
                
                <div className="action-buttons">
                    <button onClick={handleEvolve} className="evolve-btn">
                        🔁 Evolve Now
                    </button>
                    <button onClick={handleReset} className="reset-btn">
                        🗑️ Reset Drawing
                    </button>
                    <button onClick={fetchDrawing} className="refresh-btn">
                        ↻ Refresh
                    </button>
                </div>
                
                <div className="stats">
                    <div className="stat-item">
                        <span className="stat-label">Strokes:</span>
                        <span className="stat-value">{totalStrokes}</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-label">Version:</span>
                        <span className="stat-value">{version}</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-label">Avg Decay:</span>
                        <span className="stat-value">{avgDecay}</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-label">System Age:</span>
                        <span className="stat-value">{timeAlive}s</span>
                    </div>
                </div>
            </div>
            
            {/* Advanced Controls */}
            <div className="advanced-controls">
                <h4>⚡ Collapse Controls</h4>
                
                <div className="control-group">
                    <button 
                        onClick={() => handleSpecialEvolve('glitch')}
                        className="control-btn glitch-btn"
                    >
                        ⚡ Apply Pressure
                    </button>
                    
                    <button 
                        onClick={() => testGlitch('mirror')}
                        className="control-btn mirror-btn"
                    >
                        🔮 Stress: Symmetry
                    </button>
                    
                    <button 
                        onClick={() => testGlitch('pixelate')}
                        className="control-btn pixelate-btn"
                    >
                        🧱 Compression Failure
                    </button>
                    
                    <button 
                        onClick={() => testGlitch('gravity')}
                        className="control-btn gravity-btn"
                    >
                        ⬇️ Gravity Test
                    </button>
                    
                    <button 
                        onClick={() => handleSpecialEvolve('invert')}
                        className="control-btn invert-btn"
                    >
                        🎨 Invert Colors
                    </button>
                    
                    <button 
                        onClick={() => handleSpecialEvolve('explode')}
                        className="control-btn explode-btn"
                    >
                        💥 Explode Strokes
                    </button>
                </div>
                
                <div className="slider-group">
                    <div className="slider">
                        <label>Decay Speed: {decaySpeed}x</label>
                        <input
                            type="range"
                            min="0.5"
                            max="3"
                            step="0.1"
                            value={decaySpeed}
                            onChange={(e) => setDecaySpeed(parseFloat(e.target.value))}
                        />
                    </div>
                    
                    <div className="slider">
                        <label>Chaos Level: {chaosLevel}/10</label>
                        <input
                            type="range"
                            min="1"
                            max="10"
                            value={chaosLevel}
                            onChange={(e) => setChaosLevel(parseInt(e.target.value))}
                        />
                    </div>
                    
                    <div className="toggle">
                        <label>
                            <input
                                type="checkbox"
                                checked={autoEvolve}
                                onChange={(e) => setAutoEvolve(e.target.checked)}
                            />
                            Auto-Evolve (60s)
                        </label>
                    </div>
                </div>
            </div>
            
            <div className={`canvas-container ${glitchActive ? 'glitch-active' : ''}`}>
                <Stage
                    ref={stageRef}
                    width={width}
                    height={height}
                    onMouseDown={handleMouseDown}
                    onMousemove={handleMouseMove}
                    onMouseup={handleMouseUp}
                    onTouchStart={handleMouseDown}
                    onTouchMove={handleMouseMove}
                    onTouchEnd={handleMouseUp}
                    className="drawing-stage"
                >
                    <Layer>
                        {/* Background */}
                        <Line
                            points={[0, 0, width, 0, width, height, 0, height, 0, 0]}
                            stroke="#1F2937"
                            strokeWidth={2}
                            fill="#111827"
                        />
                        
                        {/* Grid lines (subtle) */}
                        {Array.from({ length: Math.floor(width / 50) }).map((_, i) => (
                            <Line
                                key={`grid-v-${i}`}
                                points={[i * 50, 0, i * 50, height]}
                                stroke="#1E293B"
                                strokeWidth={0.5}
                                opacity={0.3}
                                dash={[5, 5]}
                            />
                        ))}
                        {Array.from({ length: Math.floor(height / 50) }).map((_, i) => (
                            <Line
                                key={`grid-h-${i}`}
                                points={[0, i * 50, width, i * 50]}
                                stroke="#1E293B"
                                strokeWidth={0.5}
                                opacity={0.3}
                                dash={[5, 5]}
                            />
                        ))}
                        
                        {/* Render all strokes */}
                        {strokes.map((stroke, index) => renderStroke(stroke, index))}
                        
                        {/* Render current stroke being drawn */}
                        {currentStroke && (
                            <Line
                                points={currentStroke.points}
                                stroke={currentStroke.color}
                                strokeWidth={currentStroke.width}
                                tension={0.5}
                                lineCap="round"
                                lineJoin="round"
                                shadowBlur={5}
                                shadowColor={currentStroke.color}
                                shadowOpacity={0.3}
                            />
                        )}
                        
                        {/* Render particles */}
                        {renderParticles()}
                        
                        {/* Drawing instructions */}
                        <Text
                            x={10}
                            y={height - 40}
                            text="Draw on the canvas. Your strokes will evolve and decay over time."
                            fontSize={14}
                            fill="#9CA3AF"
                        />
                        
                        {/* Decay indicator */}
                        {strokes.length > 0 && (
                            <Text
                                x={width - 200}
                                y={10}
                                text={`${decayedStrokes} highly decayed strokes`}
                                fontSize={12}
                                fill="#FCA5A5"
                            />
                        )}
                    </Layer>
                </Stage>
            </div>
            
            {/* Analytics Panel */}
            <div className="analytics-panel">
                <h4>📈 Decay Analytics</h4>
                
                <div className="decay-chart">
                    {strokes.slice(-15).map((stroke, i) => (
                        <div 
                            key={`decay-${i}`}
                            className="decay-bar"
                            style={{
                                height: `${(stroke.decay || 0) * 50}px`,
                                backgroundColor: getDecayColor(stroke.color, stroke.decay || 0),
                                width: `${100 / Math.min(strokes.length, 15)}%`,
                                minWidth: '20px',
                                margin: '0 2px',
                                borderRadius: '3px',
                                transition: 'height 0.5s'
                            }}
                            title={`Decay: ${(stroke.decay || 0).toFixed(2)}`}
                        />
                    ))}
                </div>
                
                <div className="stats-grid">
                    <div className="stat-card">
                        <div className="stat-value stroke-count">{totalStrokes}</div>
                        <div className="stat-label">Total Strokes</div>
                    </div>
                    
                    <div className="stat-card">
                        <div className="stat-value decay-value">{avgDecay}</div>
                        <div className="stat-label">Avg Decay</div>
                    </div>
                    
                    <div className="stat-card">
                        <div className="stat-value evolve-counter">{version}</div>
                        <div className="stat-label">Evolutions</div>
                    </div>
                    
                    <div className="stat-card">
                        <div className="stat-value age-value">{timeAlive}s</div>
                        <div className="stat-label">System Age</div>
                    </div>
                </div>
                
                <div className="evolution-timeline">
                    <h5>Evolution Timeline</h5>
                    <div className="timeline">
                        {Array.from({ length: Math.min(20, version) }).map((_, i) => (
                            <div 
                                key={`timeline-${i}`}
                                className="timeline-event"
                                style={{
                                    left: `${(i / Math.min(20, version)) * 100}%`,
                                    backgroundColor: i % 3 === 0 ? '#8B5CF6' : '#3B82F6',
                                    animationDelay: `${i * 0.1}s`
                                }}
                                title={`Evolution #${version - i}`}
                            />
                        ))}
                    </div>
                </div>
                
                <div className="debug-info">
                    <div>Debug Info:</div>
                    <div>• Canvas: {width}x{height}px</div>
                    <div>• Active Glitch: {activeGlitch || 'none'}</div>
                    <div>• Particles: {particles.length}</div>
                    <div>• Auto-evolve: {autoEvolve ? 'ON' : 'OFF'}</div>
                </div>
            </div>
            
            <div className="info-panel">
                <h3>🌀 Evolutionary Drawing App - System Collapse</h3>
                <p>
                    This drawing app demonstrates "controlled collapse" - your strokes 
                    gradually decay and evolve over time, creating emergent glitch art.
                    The system becomes more interesting as it breaks down.
                </p>
                <div className="decay-info">
                    <h4>🎯 Hackathon Requirements Met:</h4>
                    <ul>
                        <li>✅ <strong>System consumes its own output</strong> - Strokes evolve based on previous states</li>
                        <li>✅ <strong>Interface represents disorder</strong> - Visual decay effects</li>
                        <li>✅ <strong>Logic rewrites itself</strong> - Glitch events change behavior</li>
                        <li>✅ <strong>Simple rules, complex outcomes</strong> - Emergent patterns from decay</li>
                        <li>✅ <strong>Intentional resets</strong> - Reset spawns new drawing cycles</li>
                    </ul>
                </div>
                <div className="glitch-effects">
                    <h4>⚡ Available Glitch Effects:</h4>
                    <div className="effects-grid">
                        <span className="effect-tag mirror-tag">Mirror</span>
                        <span className="effect-tag pixelate-tag">Pixelate</span>
                        <span className="effect-tag gravity-tag">Gravity Shift</span>
                        <span className="effect-tag invert-tag">Color Invert</span>
                        <span className="effect-tag explode-tag">Structural Failure”</span>
                        <span className="effect-tag glitch-tag">Random Glitch</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DrawingCanvas;