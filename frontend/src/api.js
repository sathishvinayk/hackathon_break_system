// frontend/src/api.js
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

export const drawingAPI = {
    // Get current drawing state
    getDrawing: () => api.get('/api/drawing'),
    
    // Add a new stroke
    addStroke: (stroke) => api.post('/api/drawing/strokes', stroke),
    
    // Trigger evolution manually
    evolveDrawing: () => api.post('/api/drawing/evolve'),
    
    // Reset the drawing
    resetDrawing: () => api.post('/api/drawing/reset'),
    
    // Health check
    healthCheck: () => api.get('/api/health'),
};

export default api;