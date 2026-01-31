// frontend/src/audio.js
class AudioManager {
    constructor() {
        this.audioContext = null;
        this.init();
    }
    
    async init() {
        if (window.AudioContext) {
            try {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
                
                // Create audio nodes
                this.gainNode = this.audioContext.createGain();
                this.gainNode.connect(this.audioContext.destination);
                this.gainNode.gain.value = 0.2; // Volume control
                
                console.log("Audio system initialized");
            } catch (error) {
                console.warn("Audio system not available:", error);
            }
        }
    }
    
    playGlitchSound() {
        if (!this.audioContext) return;
        
        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.gainNode);
            
            // Glitchy sound
            oscillator.frequency.setValueAtTime(440, this.audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(880, this.audioContext.currentTime + 0.1);
            oscillator.frequency.exponentialRampToValueAtTime(220, this.audioContext.currentTime + 0.2);
            
            gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);
            
            oscillator.type = 'sawtooth';
            oscillator.start();
            oscillator.stop(this.audioContext.currentTime + 0.3);
        } catch (error) {
            console.warn("Could not play glitch sound:", error);
        }
    }
    
    playEvolveSound(decayLevel) {
        if (!this.audioContext) return;
        
        try {
            // Create multiple oscillators for richer sound
            for (let i = 0; i < 3; i++) {
                const oscillator = this.audioContext.createOscillator();
                const gainNode = this.audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(this.gainNode);
                
                const freq = 220 * (i + 1) * (0.9 + Math.random() * 0.2);
                oscillator.frequency.setValueAtTime(freq, this.audioContext.currentTime);
                
                const decayTime = 0.1 + (decayLevel || 0) * 0.3;
                gainNode.gain.setValueAtTime(0.15, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + decayTime);
                
                oscillator.type = i === 0 ? 'sine' : i === 1 ? 'square' : 'triangle';
                oscillator.start();
                oscillator.stop(this.audioContext.currentTime + decayTime);
            }
        } catch (error) {
            console.warn("Could not play evolve sound:", error);
        }
    }
    
    playDrawSound() {
        if (!this.audioContext) return;
        
        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.gainNode);
            
            oscillator.frequency.setValueAtTime(330, this.audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(220, this.audioContext.currentTime + 0.05);
            
            gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.1);
            
            oscillator.type = 'sine';
            oscillator.start();
            oscillator.stop(this.audioContext.currentTime + 0.1);
        } catch (error) {
            console.warn("Could not play draw sound:", error);
        }
    }
    
    playResetSound() {
        if (!this.audioContext) return;
        
        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.gainNode);
            
            oscillator.frequency.setValueAtTime(880, this.audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(110, this.audioContext.currentTime + 0.5);
            
            gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.5);
            
            oscillator.type = 'sawtooth';
            oscillator.start();
            oscillator.stop(this.audioContext.currentTime + 0.5);
        } catch (error) {
            console.warn("Could not play reset sound:", error);
        }
    }
}

export const audioManager = new AudioManager();