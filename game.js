
var Game = (function() {
    var canvas, ctx;
    var gridSize = 20;
    var gridWidth, gridHeight;
    
    var snakes = [];
    var food;
    var playerCount = 1;
    
    var state = 'menu';
    var lastUpdate = 0;
    var baseInterval = 130;
    var updateInterval = 130;
    var speedModifier = 1;
    var speedModifierTimer = 0;
    
    var animationFrame;
    var lastFrameTime = 0;
    
    function init() {
        canvas = document.getElementById('game-canvas');
        ctx = canvas.getContext('2d');
        
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        document.addEventListener('keydown', handleKeyDown);

        var touchStartX = 0;
        var touchStartY = 0;

        document.addEventListener('touchstart', function(e) {
            touchStartX = e.changedTouches[0].screenX;
            touchStartY = e.changedTouches[0].screenY;
        }, { passive: false });

        document.addEventListener('touchmove', function(e) {
            if (e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') {
                e.preventDefault();
            }
        }, { passive: false });

        document.addEventListener('touchend', function(e) {
            var touchEndX = e.changedTouches[0].screenX;
            var touchEndY = e.changedTouches[0].screenY;

            var dx = touchEndX - touchStartX;
            var dy = touchEndY - touchStartY;
            var minSwipeDistance = 30;

            if (Math.abs(dx) > minSwipeDistance || Math.abs(dy) > minSwipeDistance) {
                if (Math.abs(dx) > Math.abs(dy)) {

                    if (dx > 0) handleKeyDown({ key: 'ArrowRight' });
                    else        handleKeyDown({ key: 'ArrowLeft' });
                } else {

                    if (dy > 0) handleKeyDown({ key: 'ArrowDown' });
                    else        handleKeyDown({ key: 'ArrowUp' });
                }
            }
        });
        
        UI.init();
        
        requestAnimationFrame(gameLoop);
    
    }
    
    function resizeCanvas() {
        var baseWidth = 800;
        var baseHeight = 600;
        
        gridWidth = Math.floor(baseWidth / gridSize);
        gridHeight = Math.floor(baseHeight / gridSize);
        
        canvas.width = baseWidth;
        canvas.height = baseHeight;
        
        if (food) {
            food.gridWidth = gridWidth;
            food.gridHeight = gridHeight;
        }
    }
    
    function handleKeyDown(e) {
        if (e.key === 'Escape') {
            if (state === 'playing') {
                pause();
            } else if (state === 'paused') {
                resume();
            }
            return;
        }
        
        if (state === 'playing') {
            snakes.forEach(function(snake) {
                snake.handleInput(e.key);
            });
        }
    }
    
    function start(players) {
        playerCount = players || 1;
        state = 'playing';
        
        UI.hideAllOverlays();
        UI.setMultiplayerMode(playerCount > 1);
        UI.resetScores();
        
        initSnakes();
        initFood();

        ParticleSystem.clear();
        baseInterval = 130;
        updateInterval = 130;
        speedModifier = 1;
        speedModifierTimer = 0;
        lastUpdate = performance.now();
    }
    
    function initSnakes() {
        snakes = [];
        
        var startX1 = Math.floor(gridWidth * 0.25);
        var startY1 = Math.floor(gridHeight / 2);
        
        snakes.push(new Snake({
            gridSize: gridSize,
            startX: startX1,
            startY: startY1,
            startDir: { x: 1, y: 0 },
            color: '#ee5d84',
            colorLight: '#f78aa3',
            colorDark: '#db3a66',
            playerId: 1,
            controls: {
                up: 'ArrowUp',
                down: 'ArrowDown',
                left: 'ArrowLeft',
                right: 'ArrowRight'
            }
        }));
        
        if (playerCount > 1) {
            var startX2 = Math.floor(gridWidth * 0.75);
            var startY2 = Math.floor(gridHeight / 2);
            
            snakes.push(new Snake({
                gridSize: gridSize,
                startX: startX2,
                startY: startY2,
                startDir: { x: -1, y: 0 },
                color: '#42a5f5',
                colorLight: '#64b5f6',
                colorDark: '#1e88e5',
                playerId: 2,
                controls: {
                    up: 'w',
                    down: 's',
                    left: 'a',
                    right: 'd'
                }
            }));
        }
    }
    
    function initFood() {
        food = new Food(gridSize, gridWidth, gridHeight);
        food.reset();
    }
    
    function pause() {
        if (state !== 'playing') return;
        state = 'paused';
        UI.showPauseScreen();
    }
    
    function resume() {
        if (state !== 'paused') return;
        state = 'playing';
        UI.hidePauseScreen();
        lastUpdate = performance.now();
    }
    
    function restart() {
        start(playerCount);
    }
    
    function gameLoop(timestamp) {
        var deltaTime = timestamp - lastFrameTime;
        lastFrameTime = timestamp;
        
        if (state === 'playing') {
            updateSpeedModifier();
            
            var elapsed = timestamp - lastUpdate;
            var currentInterval = updateInterval / speedModifier;
            
            if (elapsed >= currentInterval) {
                update();
                lastUpdate = timestamp - (elapsed % currentInterval);
            }
        }
        
        render();
        requestAnimationFrame(gameLoop);
    }
    
    function updateSpeedModifier() {
        if (speedModifierTimer > 0) {
            speedModifierTimer--;
            if (speedModifierTimer <= 0) {
                speedModifier = 1;
            }
        }
    }
    
    function update() {
        var allMoved = snakes.every(function(s) { return s.hasMoved; });
        if (!allMoved) {
            snakes.forEach(function(snake) { snake.updateVisuals(); });
            ParticleSystem.update();
            return;
        }

        var bounds = { width: canvas.width, height: canvas.height };
        var aliveCount = 0;
        var lastAlive = null;
        
        snakes.forEach(function(snake, index) {
            if (snake.alive) {
                var stillAlive = snake.update(bounds);
                
                if (!stillAlive) {
                    UI.shakeScreen();
                
                }
            }
            
            if (snake.alive) {
                aliveCount++;
                lastAlive = snake;
            }
        });
        
        if (playerCount > 1) {
            for (var i = 0; i < snakes.length; i++) {
                for (var j = 0; j < snakes.length; j++) {
                    if (i !== j && snakes[i].alive && snakes[j].alive) {
                        if (snakes[i].checkCollisionWith(snakes[j])) {
                            snakes[i].die();
                            snakes[j].die();
                            UI.shakeScreen();
                        }
                    }
                }
            }
            
            aliveCount = snakes.filter(function(s) { return s.alive; }).length;
        }
        
        snakes.forEach(function(snake, index) {
            if (snake.alive) {
                var collected = food.checkCollision(snake);
                
                if (collected) {
                    snake.grow(collected.type.growth);
                    snake.score += collected.type.points;
                    UI.updateScore(snake.playerId, snake.score);
                    
                    // Incrementally speed up the game
                    baseInterval = Math.max(50, 130 - Math.floor(snake.score * 0.2));
                    updateInterval = baseInterval;

                    if (collected.type.effect === 'speed') {
                        speedModifier = 1.5;
                        speedModifierTimer = 100;
                    } else if (collected.type.effect === 'slow') {
                        speedModifier = 0.6;
                        speedModifierTimer = 100;
                    }
                    
                    food.spawn(FoodTypes.NORMAL, getAllSnakeSegments());
                }
            }
        });
        
        food.update(snakes);
        ParticleSystem.update();
        
        if (aliveCount === 0 || (playerCount > 1 && aliveCount <= 1)) {
            endGame();
        }
    }
    
    function getAllSnakeSegments() {
        var segments = [];
        snakes.forEach(function(snake) {
            segments = segments.concat(snake.segments);
        });
        return segments;
    }
    
    function endGame() {
        state = 'gameover';
        
        var scores = snakes.map(function(s) { return s.score; });
        var winner = 0;
        
        if (playerCount > 1) {
            if (snakes[0].alive && !snakes[1].alive) {
                winner = 1;
            } else if (!snakes[0].alive && snakes[1].alive) {
                winner = 2;
            } else if (scores[0] > scores[1]) {
                winner = 1;
            } else if (scores[1] > scores[0]) {
                winner = 2;
            }
        }
        
        setTimeout(function() {
            UI.showGameOver(scores, playerCount, winner);
        }, 800);
    }
    
    function render() {
        ctx.fillStyle = '#fff8f9';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        drawGrid();
        
        if (food) {
            food.draw(ctx);
        }
        
        snakes.forEach(function(snake) {
            snake.draw(ctx);
        });
        
        ParticleSystem.draw(ctx);
        
        if (speedModifier !== 1 && state === 'playing') {
            drawSpeedIndicator();
        }
    }
    
    function drawGrid() {
        ctx.strokeStyle = 'rgba(251, 182, 196, 0.3)';
        ctx.lineWidth = 1;
        
        for (var x = 0; x <= canvas.width; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x + 0.5, 0);
            ctx.lineTo(x + 0.5, canvas.height);
            ctx.stroke();
        }      
        for (var y = 0; y <= canvas.height; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y + 0.5);
            ctx.lineTo(canvas.width, y + 0.5);
            ctx.stroke();
        }
    }
    
    function drawSpeedIndicator() {
        var text = speedModifier > 1 ? '⚡ FAST' : '🐢 SLOW';
        var color = speedModifier > 1 ? '#4fc3f7' : '#a5d6a7';
        
        ctx.font = '10px "Press Start 2P"';
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.fillText(text, canvas.width / 2, 24);
    }
    
    document.addEventListener('DOMContentLoaded', init);
    
    return {
        start: start,
        pause: pause,
        resume: resume,
        restart: restart
    };
})();