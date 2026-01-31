// backend/main.go
package main

import (
	"fmt"
	"log"
	"math"
	"net/http"
	"os"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
)

// Stroke represents a single drawing stroke
type Stroke struct {
	ID        string    `json:"id"`
	Points    []Point   `json:"points"`
	Color     string    `json:"color"`
	Width     float64   `json:"width"`
	CreatedAt time.Time `json:"createdAt"`
	Decay     float64   `json:"decay"` // 0.0 to 1.0, how much it has decayed
}

// Point represents a single point in a stroke
type Point struct {
	X float64 `json:"x"`
	Y float64 `json:"y"`
}

// DrawingState holds the current state of the drawing
type DrawingState struct {
	Strokes []Stroke `json:"strokes"`
	Version int      `json:"version"`
}

var drawingState = DrawingState{
	Strokes: []Stroke{},
	Version: 1,
}

func main() {
	// Initialize Gin router
	router := gin.Default()

	// Configure CORS
	router.Use(func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}

		c.Next()
	})

	// API Routes
	router.GET("/api/drawing", getDrawing)
	router.POST("/api/drawing/strokes", addStroke)
	router.POST("/api/drawing/evolve", evolveDrawing)
	router.POST("/api/drawing/reset", resetDrawing)
	router.POST("/api/drawing/special-evolve", specialEvolve)
	router.POST("/api/drawing/test-glitch", testGlitch)
	router.GET("/api/health", healthCheck)
	router.GET("/api/debug", debugInfo)

	// Start evolution ticker in background
	go startEvolutionTicker()

	// Determine port
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("🚀 Server starting on port %s", port)
	log.Fatal(router.Run(":" + port))
}

// Health check endpoint
func healthCheck(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"status": "healthy",
		"time":   time.Now().Unix(),
	})
}

// Get current drawing state
func getDrawing(c *gin.Context) {
	c.JSON(http.StatusOK, drawingState)
}

// Debug endpoint
func debugInfo(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"strokes_count": len(drawingState.Strokes),
		"strokes":       drawingState.Strokes,
		"version":       drawingState.Version,
	})
}

// Add a new stroke
func addStroke(c *gin.Context) {
	var stroke Stroke
	if err := c.BindJSON(&stroke); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Set ID and timestamp
	stroke.ID = generateID()
	stroke.CreatedAt = time.Now()
	stroke.Decay = 0.0

	drawingState.Strokes = append(drawingState.Strokes, stroke)
	drawingState.Version++

	c.JSON(http.StatusCreated, stroke)
}

// Evolve the drawing (apply decay and mutations)
func evolveDrawing(c *gin.Context) {
	evolveStrokes()
	drawingState.Version++
	c.JSON(http.StatusOK, drawingState)
}

// Reset the drawing
func resetDrawing(c *gin.Context) {
	drawingState = DrawingState{
		Strokes: []Stroke{},
		Version: 1,
	}
	c.JSON(http.StatusOK, drawingState)
}

// Special evolution endpoint
func specialEvolve(c *gin.Context) {
	var request struct {
		Effect    string  `json:"effect"`
		Intensity float64 `json:"intensity"`
	}

	if err := c.BindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	log.Printf("Special evolution: %s (intensity: %.1f)", request.Effect, request.Intensity)

	switch request.Effect {
	case "glitch":
		applyGlitchEffect(request.Intensity)
	case "invert":
		applyInvertEffect()
	case "explode":
		applyExplodeEffect(request.Intensity)
	case "melt":
		applyMeltEffect(request.Intensity)
	default:
		evolveStrokes()
	}

	drawingState.Version++
	c.JSON(http.StatusOK, drawingState)
}

// Test glitch endpoint
func testGlitch(c *gin.Context) {
	var request struct {
		Type string `json:"type"`
	}

	if err := c.BindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	switch request.Type {
	case "mirror":
		mirrorStrokes()
	case "pixelate":
		pixelateStrokes()
	case "gravity":
		gravityShift()
	case "invert":
		for i := range drawingState.Strokes {
			drawingState.Strokes[i].Color = invertColor(drawingState.Strokes[i].Color)
		}
	default:
		triggerGlitchEvent()
	}

	drawingState.Version++
	c.JSON(http.StatusOK, gin.H{
		"message": fmt.Sprintf("Glitch triggered: %s", request.Type),
		"version": drawingState.Version,
	})
}

// Helper function to generate unique ID
func generateID() string {
	return time.Now().Format("20060102150405") + "-" + randomString(6)
}

func randomString(n int) string {
	const letters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
	result := make([]byte, n)
	for i := range result {
		result[i] = letters[time.Now().Nanosecond()%len(letters)]
	}
	return string(result)
}

// Start a background ticker to evolve the drawing automatically
func startEvolutionTicker() {
	ticker := time.NewTicker(30 * time.Second) // Evolve every 30 seconds
	defer ticker.Stop()

	for range ticker.C {
		evolveStrokes()
		drawingState.Version++
		log.Printf("🔁 Auto-evolved drawing. Version: %d, Strokes: %d",
			drawingState.Version, len(drawingState.Strokes))
	}
}

// Apply evolution rules to strokes
func evolveStrokes() {
	if len(drawingState.Strokes) == 0 {
		return
	}

	// Add a chance for "glitch events" (10% chance)
	if randomFloat() < 0.1 {
		triggerGlitchEvent()
	}

	for i := range drawingState.Strokes {
		stroke := &drawingState.Strokes[i]
		originalDecay := stroke.Decay

		// Progressive decay with occasional jumps
		if randomFloat() < 0.3 {
			// Sudden decay jump (simulating "collapse")
			stroke.Decay = min(stroke.Decay+0.3, 1.0)
		} else {
			// Normal gradual decay
			stroke.Decay = min(stroke.Decay+0.15, 1.0)
		}

		// Apply different effects based on decay level
		applyStrokeEffects(stroke, originalDecay)
	}

	// Add special effects based on overall decay level
	addSpecialEffects()
}

func applyStrokeEffects(stroke *Stroke, originalDecay float64) {
	// PHASE 1: Early decay - subtle changes
	if stroke.Decay > 0.2 && originalDecay <= 0.2 {
		// First major change - color shift
		stroke.Color = getPhaseColor(stroke.Decay)

		// Slight point scattering
		scatterPoints(stroke, 5)
	}

	// PHASE 2: Medium decay - noticeable distortion
	if stroke.Decay > 0.5 && originalDecay <= 0.5 {
		// Duplicate with offset (ghosting effect)
		if randomFloat() < 0.4 {
			createGhostStroke(stroke)
		}

		// More aggressive scattering
		scatterPoints(stroke, 15)

		// Change stroke style
		stroke.Width = stroke.Width * (0.5 + randomFloat()*0.5)
	}

	// PHASE 3: Advanced decay - heavy glitching
	if stroke.Decay > 0.8 && originalDecay <= 0.8 {
		// Fragment into pieces
		if randomFloat() < 0.6 {
			fragmentHeavily(stroke)
		}

		// Random color flashes
		if randomFloat() < 0.3 {
			stroke.Color = getGlitchColor()
		}

		// Extreme scattering
		scatterPoints(stroke, 30)
	}
}

func triggerGlitchEvent() {
	log.Println("⚡ GLITCH EVENT TRIGGERED!")

	// Random glitch effects
	glitchType := time.Now().Nanosecond() % 5 // Now 5 options

	switch glitchType {
	case 0:
		// Color inversion event
		for i := range drawingState.Strokes {
			drawingState.Strokes[i].Color = invertColor(drawingState.Strokes[i].Color)
		}
		log.Println("  Color inversion glitch")

	case 1:
		// Mirror/duplicate all strokes
		mirrorStrokes()
		log.Println("  Mirror duplication glitch")

	case 2:
		// Pixelate effect
		pixelateStrokes()
		log.Println("  Pixelation glitch")

	case 3:
		// Gravity shift
		gravityShift()
		log.Println("  Gravity shift glitch")

	case 4:
		// Combination glitch
		log.Println("  Combination glitch!")
		if randomFloat() < 0.5 {
			mirrorStrokes()
		}
		if randomFloat() < 0.5 {
			pixelateStrokes()
		}
		if randomFloat() < 0.5 {
			cycleColors()
		}
	}

	// Always add some decay during glitch events
	for i := range drawingState.Strokes {
		drawingState.Strokes[i].Decay = min(drawingState.Strokes[i].Decay+0.05, 1.0)
	}
}

func addSpecialEffects() {
	// Random chance for special effects
	effectChance := randomFloat()

	if effectChance < 0.1 {
		// Color cycle effect
		cycleColors()
	} else if effectChance < 0.2 {
		// Stroke duplication effect
		duplicateRandomStrokes()
	} else if effectChance < 0.25 {
		// Fade out oldest strokes
		fadeOldestStrokes()
	}
}

func mirrorStrokes() {
	if len(drawingState.Strokes) == 0 {
		return
	}

	log.Println("🔮 Mirroring all strokes...")
	newStrokes := []Stroke{}

	for _, stroke := range drawingState.Strokes {
		// Create mirrored version (flip horizontally)
		mirrored := Stroke{
			ID:        generateID() + "-mirror",
			Points:    make([]Point, len(stroke.Points)),
			Color:     stroke.Color,
			Width:     stroke.Width,
			CreatedAt: time.Now(),
			Decay:     stroke.Decay * 0.8, // Mirrored strokes start less decayed
		}

		// Mirror around center (500 for 1000px canvas)
		for i, point := range stroke.Points {
			mirrored.Points[i] = Point{
				X: 1000 - point.X, // Mirror horizontally
				Y: point.Y,
			}
		}

		newStrokes = append(newStrokes, mirrored)

		// Also create vertical mirror sometimes
		if randomFloat() < 0.3 {
			verticalMirror := Stroke{
				ID:        generateID() + "-vmirror",
				Points:    make([]Point, len(stroke.Points)),
				Color:     adjustColorBrightness(stroke.Color, 0.7),
				Width:     stroke.Width * 0.8,
				CreatedAt: time.Now(),
				Decay:     stroke.Decay,
			}

			for i, point := range stroke.Points {
				verticalMirror.Points[i] = Point{
					X: point.X,
					Y: 700 - point.Y, // Mirror vertically (for 700px canvas)
				}
			}

			newStrokes = append(newStrokes, verticalMirror)
		}
	}

	drawingState.Strokes = append(drawingState.Strokes, newStrokes...)
	log.Printf("Added %d mirrored strokes", len(newStrokes))
}

func pixelateStrokes() {
	if len(drawingState.Strokes) == 0 {
		return
	}

	log.Println("🧱 Pixelating strokes...")

	for i := range drawingState.Strokes {
		stroke := &drawingState.Strokes[i]

		if len(stroke.Points) < 2 {
			continue
		}

		// Simplify to grid points (pixelate)
		gridSize := 20.0 // Pixel size
		simplifiedPoints := []Point{}

		for _, point := range stroke.Points {
			// Snap to grid
			snappedX := math.Floor(point.X/gridSize) * gridSize
			snappedY := math.Floor(point.Y/gridSize) * gridSize

			// Only add if different from last point
			if len(simplifiedPoints) == 0 ||
				simplifiedPoints[len(simplifiedPoints)-1].X != snappedX ||
				simplifiedPoints[len(simplifiedPoints)-1].Y != snappedY {
				simplifiedPoints = append(simplifiedPoints, Point{
					X: snappedX + gridSize/2, // Center in grid cell
					Y: snappedY + gridSize/2,
				})
			}
		}

		// Update stroke with pixelated points
		if len(simplifiedPoints) > 1 {
			stroke.Points = simplifiedPoints
			stroke.Width = gridSize * 0.8 // Make width match pixel size

			// Change to pixel art style colors
			if randomFloat() < 0.5 {
				stroke.Color = getPixelColor()
			}
		}
	}
}

func gravityShift() {
	if len(drawingState.Strokes) == 0 {
		return
	}

	log.Println("⬇️ Applying gravity shift...")

	// Determine gravity direction
	direction := time.Now().Nanosecond() % 4
	var gravityX, gravityY float64

	switch direction {
	case 0: // Down
		gravityX, gravityY = 0, 50
		log.Println("  Gravity: Downward")
	case 1: // Up
		gravityX, gravityY = 0, -50
		log.Println("  Gravity: Upward")
	case 2: // Left
		gravityX, gravityY = -50, 0
		log.Println("  Gravity: Left")
	case 3: // Right
		gravityX, gravityY = 50, 0
		log.Println("  Gravity: Right")
	}

	// Apply gravity to all points
	for i := range drawingState.Strokes {
		stroke := &drawingState.Strokes[i]

		for j := range stroke.Points {
			stroke.Points[j].X += gravityX * (1 - stroke.Decay) // Less effect on decayed strokes
			stroke.Points[j].Y += gravityY * (1 - stroke.Decay)

			// Keep within canvas bounds
			stroke.Points[j].X = clamp(stroke.Points[j].X, 0, 1000)
			stroke.Points[j].Y = clamp(stroke.Points[j].Y, 0, 700)
		}

		// Increase decay due to gravity stress
		stroke.Decay = min(stroke.Decay+0.1, 1.0)
	}

	// Create "gravity trails" for some strokes
	if randomFloat() < 0.3 {
		createGravityTrails(direction)
	}
}

// ===== HELPER FUNCTIONS =====

func scatterPoints(stroke *Stroke, intensity float64) {
	for i := range stroke.Points {
		stroke.Points[i].X += (randomFloat() - 0.5) * intensity
		stroke.Points[i].Y += (randomFloat() - 0.5) * intensity
	}
}

func createGhostStroke(original *Stroke) {
	ghost := Stroke{
		ID:        generateID() + "-ghost",
		Points:    make([]Point, len(original.Points)),
		Color:     "#FFFFFF20", // Semi-transparent white
		Width:     original.Width * 0.3,
		CreatedAt: time.Now(),
		Decay:     original.Decay + 0.2,
	}

	// Offset ghost points
	offsetX := (randomFloat() - 0.5) * 40
	offsetY := (randomFloat() - 0.5) * 40

	for i, p := range original.Points {
		ghost.Points[i] = Point{
			X: p.X + offsetX,
			Y: p.Y + offsetY,
		}
	}

	drawingState.Strokes = append(drawingState.Strokes, ghost)
}

func fragmentHeavily(stroke *Stroke) {
	if len(stroke.Points) < 3 {
		return
	}

	// Create multiple fragments
	fragments := 2 + time.Now().Nanosecond()%3

	for f := 0; f < fragments; f++ {
		fragment := Stroke{
			ID:        generateID() + "-frag",
			Points:    []Point{},
			Color:     stroke.Color,
			Width:     stroke.Width * 0.5,
			CreatedAt: time.Now(),
			Decay:     min(stroke.Decay+0.1, 1.0),
		}

		// Take a segment of the original stroke
		start := (f * len(stroke.Points)) / fragments
		end := ((f + 1) * len(stroke.Points)) / fragments

		if end-start >= 2 {
			for i := start; i < end && i < len(stroke.Points); i++ {
				// Add jitter to each point
				fragment.Points = append(fragment.Points, Point{
					X: stroke.Points[i].X + (randomFloat()-0.5)*20,
					Y: stroke.Points[i].Y + (randomFloat()-0.5)*20,
				})
			}
			drawingState.Strokes = append(drawingState.Strokes, fragment)
		}
	}
}

func cycleColors() {
	// Cycle through a color palette
	colors := []string{
		"#FF6B6B", "#4ECDC4", "#FFD166", "#06D6A0",
		"#118AB2", "#EF476F", "#073B4C", "#7209B7",
	}

	colorIndex := time.Now().Nanosecond() % len(colors)

	for i := range drawingState.Strokes {
		// Cycle colors based on stroke age/decay
		if i%3 == 0 {
			drawingState.Strokes[i].Color = colors[(colorIndex+i)%len(colors)]
		}
	}
}

func duplicateRandomStrokes() {
	if len(drawingState.Strokes) < 2 {
		return
	}

	duplicates := 0
	maxDuplicates := minInt(5, len(drawingState.Strokes)/2)

	for d := 0; d < maxDuplicates; d++ {
		idx := time.Now().Nanosecond() % len(drawingState.Strokes)
		original := drawingState.Strokes[idx]

		duplicate := Stroke{
			ID:        generateID() + "-dup",
			Points:    make([]Point, len(original.Points)),
			Color:     adjustColorBrightness(original.Color, 0.8),
			Width:     original.Width * 0.7,
			CreatedAt: time.Now(),
			Decay:     original.Decay * 0.5,
		}

		// Offset duplicate slightly
		offsetX := (randomFloat() - 0.5) * 30
		offsetY := (randomFloat() - 0.5) * 30

		for i, point := range original.Points {
			duplicate.Points[i] = Point{
				X: point.X + offsetX,
				Y: point.Y + offsetY,
			}
		}

		drawingState.Strokes = append(drawingState.Strokes, duplicate)
		duplicates++
	}

	if duplicates > 0 {
		log.Printf("Duplicated %d strokes", duplicates)
	}
}

func fadeOldestStrokes() {
	if len(drawingState.Strokes) == 0 {
		return
	}

	// Find and fade oldest 20% of strokes
	fadeCount := maxInt(1, len(drawingState.Strokes)/5)

	for i := 0; i < fadeCount && i < len(drawingState.Strokes); i++ {
		drawingState.Strokes[i].Decay = min(drawingState.Strokes[i].Decay+0.3, 1.0)

		// Make them more transparent
		if drawingState.Strokes[i].Decay > 0.8 {
			// Convert to gray for very old strokes
			drawingState.Strokes[i].Color = "#888888"
		}
	}

	log.Printf("Faded %d oldest strokes", fadeCount)
}

func createGravityTrails(direction int) {
	// Create trailing copies of some strokes
	trailStrokes := 0

	for i := 0; i < minInt(3, len(drawingState.Strokes)); i++ {
		idx := time.Now().Nanosecond() % len(drawingState.Strokes)
		original := drawingState.Strokes[idx]

		if len(original.Points) < 2 {
			continue
		}

		// Create 2-3 trail copies
		copies := 2 + time.Now().Nanosecond()%2

		for c := 0; c < copies; c++ {
			trail := Stroke{
				ID:        generateID() + "-trail",
				Points:    make([]Point, len(original.Points)),
				Color:     adjustColorBrightness(original.Color, 0.4+float64(c)*0.2),
				Width:     original.Width * (0.3 + float64(c)*0.2),
				CreatedAt: time.Now(),
				Decay:     original.Decay + 0.2*float64(c),
			}

			// Offset based on gravity direction
			for j, point := range original.Points {
				offset := float64(c+1) * 10

				switch direction {
				case 0: // Down
					trail.Points[j] = Point{X: point.X, Y: point.Y + offset}
				case 1: // Up
					trail.Points[j] = Point{X: point.X, Y: point.Y - offset}
				case 2: // Left
					trail.Points[j] = Point{X: point.X - offset, Y: point.Y}
				case 3: // Right
					trail.Points[j] = Point{X: point.X + offset, Y: point.Y}
				}
			}

			drawingState.Strokes = append(drawingState.Strokes, trail)
			trailStrokes++
		}
	}

	if trailStrokes > 0 {
		log.Printf("Created %d gravity trail strokes", trailStrokes)
	}
}

func applyGlitchEffect(intensity float64) {
	for i := range drawingState.Strokes {
		stroke := &drawingState.Strokes[i]

		// Random color shift
		stroke.Color = getGlitchColor()

		// Extreme point scattering
		for j := range stroke.Points {
			stroke.Points[j].X += (randomFloat() - 0.5) * 50 * intensity
			stroke.Points[j].Y += (randomFloat() - 0.5) * 50 * intensity
		}

		// Rapid decay
		stroke.Decay = min(stroke.Decay+0.5*intensity, 1.0)
	}
}

func applyInvertEffect() {
	for i := range drawingState.Strokes {
		drawingState.Strokes[i].Color = invertColor(drawingState.Strokes[i].Color)
	}
}

func applyExplodeEffect(intensity float64) {
	// Create exploded versions of strokes
	newStrokes := []Stroke{}

	for _, stroke := range drawingState.Strokes {
		fragments := int(3 + intensity*2)

		for f := 0; f < fragments; f++ {
			fragment := Stroke{
				ID:        generateID() + "-explode",
				Points:    make([]Point, len(stroke.Points)),
				Color:     getGlitchColor(),
				Width:     stroke.Width * 0.3,
				CreatedAt: time.Now(),
				Decay:     min(stroke.Decay+0.3, 1.0),
			}

			// Scatter points outward
			centerX, centerY := getStrokeCenter(stroke)
			for j, p := range stroke.Points {
				dx := p.X - centerX
				dy := p.Y - centerY

				fragment.Points[j] = Point{
					X: p.X + dx*0.5*intensity + (randomFloat()-0.5)*30,
					Y: p.Y + dy*0.5*intensity + (randomFloat()-0.5)*30,
				}
			}

			newStrokes = append(newStrokes, fragment)
		}
	}

	drawingState.Strokes = append(drawingState.Strokes, newStrokes...)
}

func applyMeltEffect(intensity float64) {
	for i := range drawingState.Strokes {
		stroke := &drawingState.Strokes[i]

		// Make points "melt" downward
		for j := range stroke.Points {
			stroke.Points[j].Y += 20 * intensity

			// Add horizontal spread as it melts
			stroke.Points[j].X += (randomFloat() - 0.5) * 10 * intensity
		}

		// Increase decay
		stroke.Decay = min(stroke.Decay+0.2*intensity, 1.0)

		// Change to warm "melt" colors
		if stroke.Decay > 0.5 {
			stroke.Color = getMeltColor()
		}
	}
}

func getStrokeCenter(stroke Stroke) (float64, float64) {
	if len(stroke.Points) == 0 {
		return 0, 0
	}

	var sumX, sumY float64
	for _, p := range stroke.Points {
		sumX += p.X
		sumY += p.Y
	}

	return sumX / float64(len(stroke.Points)), sumY / float64(len(stroke.Points))
}

// ===== UTILITY FUNCTIONS =====

func randomFloat() float64 {
	return float64(time.Now().Nanosecond()%1000) / 1000.0
}

func getPhaseColor(decay float64) string {
	// Color progression with more interesting transitions
	colors := []string{
		"#3B82F6", // Blue
		"#8B5CF6", // Purple
		"#EC4899", // Pink
		"#F59E0B", // Amber
		"#10B981", // Emerald
		"#EF4444", // Red
		"#6B7280", // Gray
		"#000000", // Black
	}

	phase := int(decay * float64(len(colors)-1))
	if phase >= len(colors) {
		phase = len(colors) - 1
	}
	return colors[phase]
}

func getGlitchColor() string {
	glitchColors := []string{
		"#FF00FF", // Magenta
		"#00FFFF", // Cyan
		"#FFFF00", // Yellow
		"#FF0000", // Bright Red
		"#00FF00", // Lime
		"#FF6B6B", // Coral
		"#4ECDC4", // Turquoise
	}
	return glitchColors[time.Now().Nanosecond()%len(glitchColors)]
}

func getMeltColor() string {
	meltColors := []string{
		"#FF6B35", // Orange
		"#F59E0B", // Amber
		"#D97706", // Warm Brown
		"#DC2626", // Red
		"#EA580C", // Orange Red
	}
	return meltColors[time.Now().Nanosecond()%len(meltColors)]
}

func invertColor(hex string) string {
	if len(hex) != 7 {
		return hex
	}

	r, _ := strconv.ParseInt(hex[1:3], 16, 64)
	g, _ := strconv.ParseInt(hex[3:5], 16, 64)
	b, _ := strconv.ParseInt(hex[5:7], 16, 64)

	r = 255 - r
	g = 255 - g
	b = 255 - b

	return fmt.Sprintf("#%02X%02X%02X", r, g, b)
}

func adjustColorBrightness(hexColor string, factor float64) string {
	if len(hexColor) != 7 || hexColor[0] != '#' {
		return hexColor
	}

	// Parse RGB
	r, _ := strconv.ParseInt(hexColor[1:3], 16, 64)
	g, _ := strconv.ParseInt(hexColor[3:5], 16, 64)
	b, _ := strconv.ParseInt(hexColor[5:7], 16, 64)

	// Adjust brightness
	r = int64(float64(r) * factor)
	g = int64(float64(g) * factor)
	b = int64(float64(b) * factor)

	// Clamp to 0-255
	r = clampInt(r, 0, 255)
	g = clampInt(g, 0, 255)
	b = clampInt(b, 0, 255)

	return fmt.Sprintf("#%02X%02X%02X", r, g, b)
}

func getPixelColor() string {
	pixelColors := []string{
		"#FF0000", "#00FF00", "#0000FF", // Primary RGB
		"#FFFF00", "#FF00FF", "#00FFFF", // Secondary
		"#FF6B35", "#004E89", "#1A936F", // Earth tones
	}
	return pixelColors[time.Now().Nanosecond()%len(pixelColors)]
}

func clamp(value, min, max float64) float64 {
	if value < min {
		return min
	}
	if value > max {
		return max
	}
	return value
}

func clampInt(value int64, min, max int64) int64 {
	if value < min {
		return min
	}
	if value > max {
		return max
	}
	return value
}

func min(a, b float64) float64 {
	if a < b {
		return a
	}
	return b
}

func maxInt(a, b int) int {
	if a > b {
		return a
	}
	return b
}

func minInt(a, b int) int {
	if a < b {
		return a
	}
	return b
}
