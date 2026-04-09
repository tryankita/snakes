

var Game = (function() {
    var canvas, ctx;
    var gridSize = 20;
    var gridWidth, gridHeight;
    
    var snakes = [];
    var food;
    var playerCount = 1;
    var mode = 'local';
    var onlineRole = null;
    var localPlayerId = 1;
    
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
            if (mode === 'online') {
                return;
            }

            if (state === 'playing') {
                pause();
            } else if (state === 'paused') {
                resume();
            }
            return;
        }
        
        if (state === 'playing') {
            if (mode === 'online') {
                var localSnake = snakes[localPlayerId - 1];
                if (localSnake) {
                    localSnake.handleInput(e.key);
                }

                if (typeof OnlineMultiplayer !== 'undefined' && typeof OnlineMultiplayer.sendInput === 'function') {
                    OnlineMultiplayer.sendInput({
                        playerId: localPlayerId,
                        key: e.key
                    });
                }
            } else {
                snakes.forEach(function(snake) {
                    snake.handleInput(e.key);
                });
            }
        }
    }
    
    function start(players) {
        playerCount = players || 1;
        mode = 'local';
        onlineRole = null;
        localPlayerId = 1;
        state = 'playing';
        
        UI.hideAllOverlays();
        UI.setMultiplayerMode(playerCount > 1);
        UI.resetScores();
        
        initSnakes();
        initFood();
        
        ParticleSystem.clear();
        speedModifier = 1;
        speedModifierTimer = 0;
        lastUpdate = performance.now();
    }

    function startOnline(session) {
        playerCount = 2;
        mode = 'online';
        onlineRole = session && session.role ? session.role : 'host';
        localPlayerId = session && session.localPlayerId ? session.localPlayerId : 1;
        state = 'playing';

        UI.hideAllOverlays();
        UI.setMultiplayerMode(true);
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
            var playerTwoControls = mode === 'online'
                ? {
                    up: 'ArrowUp',
                    down: 'ArrowDown',
                    left: 'ArrowLeft',
                    right: 'ArrowRight'
                }
                : {
                    up: 'w',
                    down: 's',
                    left: 'a',
                    right: 'd'
                };
            
            snakes.push(new Snake({
                gridSize: gridSize,
                startX: startX2,
                startY: startY2,
                startDir: { x: -1, y: 0 },
                color: '#42a5f5',
                colorLight: '#64b5f6',
                colorDark: '#1e88e5',
                playerId: 2,
                controls: playerTwoControls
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
        if (mode === 'online') {
            if (typeof OnlineMultiplayer !== 'undefined' && typeof OnlineMultiplayer.restartMatch === 'function') {
                OnlineMultiplayer.restartMatch();
            }
            return;
        }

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
        if (mode === 'online' && onlineRole === 'guest') {
            snakes.forEach(function(snake) {
                snake.updateVisuals();
            });
            ParticleSystem.update();
            return;
        }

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

                      var maxScore = Math.max.apply(null, snakes.map(function(s) { return s.score; }));
                      baseInterval = Math.max(50, 130 - Math.floor(maxScore * 0.2));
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

        if (mode === 'online' && onlineRole === 'host' && typeof OnlineMultiplayer !== 'undefined' && typeof OnlineMultiplayer.sendSnapshot === 'function') {
            OnlineMultiplayer.sendSnapshot(buildSnapshot());
        }
        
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

    function buildSnapshot() {
        var snakeSnapshots = snakes.map(function(snake) {
            return {
                segments: snake.segments.map(function(seg) {
                    return { x: seg.x, y: seg.y };
                }),
                direction: { x: snake.direction.x, y: snake.direction.y },
                nextDirection: { x: snake.nextDirection.x, y: snake.nextDirection.y },
                growing: snake.growing,
                alive: snake.alive,
                score: snake.score
            };
        });

        var foodItems = [];
        if (food && food.items) {
            foodItems = food.items.map(function(item) {
                return {
                    x: item.x,
                    y: item.y,
                    typeKey: foodTypeToKey(item.type),
                    scale: item.scale,
                    spawnTime: item.spawnTime
                };
            });
        }

        return {
            snakes: snakeSnapshots,
            foodItems: foodItems,
            speedModifier: speedModifier,
            speedModifierTimer: speedModifierTimer
        };
    }

    function foodTypeToKey(type) {
        var keys = Object.keys(FoodTypes);
        for (var i = 0; i < keys.length; i++) {
            if (FoodTypes[keys[i]] === type) {
                return keys[i];
            }
        }
        return 'NORMAL';
    }

    function keyToFoodType(typeKey) {
        return FoodTypes[typeKey] || FoodTypes.NORMAL;
    }

    function applyOnlineSnapshot(snapshot) {
        if (mode !== 'online' || onlineRole !== 'guest' || !snapshot) {
            return;
        }

        if (!snakes.length) {
            return;
        }

        (snapshot.snakes || []).forEach(function(remoteSnake, index) {
            var snake = snakes[index];
            if (!snake || !remoteSnake) {
                return;
            }

            snake.segments = (remoteSnake.segments || []).map(function(seg) {
                return { x: seg.x, y: seg.y };
            });

            if (remoteSnake.direction) {
                snake.direction = { x: remoteSnake.direction.x, y: remoteSnake.direction.y };
            }

            if (remoteSnake.nextDirection) {
                snake.nextDirection = { x: remoteSnake.nextDirection.x, y: remoteSnake.nextDirection.y };
            }

            snake.growing = remoteSnake.growing || 0;
            snake.alive = remoteSnake.alive !== false;
            snake.score = remoteSnake.score || 0;

            if (!snake.visualSegments || !snake.visualSegments.length) {
                snake.visualSegments = snake.segments.map(function(seg) {
                    return { x: seg.x, y: seg.y };
                });
            }

            while (snake.visualSegments.length < snake.segments.length) {
                var last = snake.segments[snake.segments.length - 1] || { x: 0, y: 0 };
                snake.visualSegments.push({ x: last.x, y: last.y });
            }

            while (snake.visualSegments.length > snake.segments.length) {
                snake.visualSegments.pop();
            }

            UI.updateScore(snake.playerId, snake.score);
        });

        if (food) {
            food.items = (snapshot.foodItems || []).map(function(item) {
                return {
                    x: item.x,
                    y: item.y,
                    type: keyToFoodType(item.typeKey),
                    scale: typeof item.scale === 'number' ? item.scale : 1,
                    spawnTime: item.spawnTime || Date.now()
                };
            });
        }

        speedModifier = typeof snapshot.speedModifier === 'number' ? snapshot.speedModifier : 1;
        speedModifierTimer = typeof snapshot.speedModifierTimer === 'number' ? snapshot.speedModifierTimer : 0;
    }

    function applyRemoteInput(payload) {
        if (mode !== 'online' || onlineRole !== 'host' || !payload) {
            return;
        }

        if (payload.playerId !== 2 || !snakes[1]) {
            return;
        }

        snakes[1].handleInput(payload.key);
    }

    function applyRemoteGameOver(result) {
        if (mode !== 'online' || onlineRole !== 'guest') {
            return;
        }

        state = 'gameover';

        var scores = result && result.scores ? result.scores : snakes.map(function(s) { return s.score; });
        var winner = result && result.winner !== undefined ? parseInt(result.winner, 10) : 0;

        setTimeout(function() {
            UI.showGameOver(scores, 2, winner);
        }, 300);
    }

    function forceEndOnlineSession() {
        if (mode !== 'online') {
            return;
        }

        state = 'gameover';

        var scores = snakes.map(function(s) { return s.score; });
        setTimeout(function() {
            UI.showGameOver(scores, 2, 0);
        }, 300);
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

        if (mode === 'online' && onlineRole === 'host' && typeof OnlineMultiplayer !== 'undefined' && typeof OnlineMultiplayer.sendGameOver === 'function') {
            OnlineMultiplayer.sendGameOver({
                scores: scores,
                winner: winner
            });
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

    function setUpdateInterval(value) {
        if (typeof value !== 'number' || value < 30) {
            return;
        }

        baseInterval = value;
        updateInterval = value;
    }
    
    document.addEventListener('DOMContentLoaded', init);
    
    return {
        start: start,
        startOnline: startOnline,
        pause: pause,
        resume: resume,
        restart: restart,
        applyRemoteInput: applyRemoteInput,
        applyOnlineSnapshot: applyOnlineSnapshot,
        applyRemoteGameOver: applyRemoteGameOver,
        forceEndOnlineSession: forceEndOnlineSession,
        isOnline: function() { return mode === 'online'; },
        isGameOver: function() { return state === 'gameover'; },
        getOnlineRole: function() { return onlineRole; },
        setUpdateInterval: setUpdateInterval
    };
    })();