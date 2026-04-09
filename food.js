
var FoodTypes = {
    NORMAL: {
        color: '#ff6b8a',
        colorInner: '#ff8fa8',
        points: 10,
        growth: 1
    },
    BONUS: {
        color: '#ffd700',
        colorInner: '#ffeb3b',
        points: 30,
        growth: 2
    },
    SPEED: {
        color: '#4fc3f7',
        colorInner: '#81d4fa',
        points: 15,
        growth: 0,
        effect: 'speed'
    },
    SLOW: {
        color: '#a5d6a7',
        colorInner: '#c8e6c9',
        points: 15,
        growth: 0,
        effect: 'slow'
    }
};

function Food(gridSize, gridWidth, gridHeight) {
    this.gridSize = gridSize;
    this.gridWidth = gridWidth;
    this.gridHeight = gridHeight;
    
    this.items = [];
    this.maxItems = 3;
    this.spawnTimer = 0;
    this.spawnInterval = 300;
    
this.pulsePhase = 0;
}

Food.prototype.reset = function() {
    this.items = [];
    this.spawnTimer = 0;
    this.spawn(FoodTypes.NORMAL);
};

Food.prototype.spawn = function(type, excludePositions) {
    excludePositions = excludePositions || [];
    
    var attempts = 0;
    var maxAttempts = 100;
    var validPosition = false;
    var x, y;
    
    while (!validPosition && attempts < maxAttempts) {
        x = Math.floor(Math.random() * this.gridWidth) * this.gridSize;
        y = Math.floor(Math.random() * this.gridHeight) * this.gridSize;
        
        validPosition = true;
        for (var i = 0; i < this.items.length; i++) {
            if (this.items[i].x === x && this.items[i].y === y) {
                validPosition = false;
                break;
            }
        }
        
        if (validPosition) {
            for (var j = 0; j < excludePositions.length; j++) {
                var pos = excludePositions[j];
                if (pos.x === x && pos.y === y) {
                    validPosition = false;
                    break;
                }
            }
        }
        
        attempts++;
}
    
    if (validPosition) {
        this.items.push({
            x: x,
            y: y,
            type: type,
            spawnTime: Date.now(),
            scale: 0
        });
    }
};

Food.prototype.update = function(snakes) {
    var self = this;
    
    this.pulsePhase += 0.08;
    
    this.items.forEach(function(item) {
        if (item.scale < 1) {
            item.scale = Math.min(1, item.scale + 0.12);
        }
    });
    
    if (this.items.length < this.maxItems) {
        this.spawnTimer++;
        
        if (this.spawnTimer >= this.spawnInterval) {
            this.spawnTimer = 0;
            
            var allSegments = [];
snakes.forEach(function(snake) {
                if (snake.alive) {
                    allSegments = allSegments.concat(snake.segments);
                }
});

            var roll = Math.random();
            var foodType;

            if (roll < 0.7) {
                foodType = FoodTypes.NORMAL;
            } else if (roll < 0.85) {
                foodType = FoodTypes.BONUS;
            } else if (roll < 0.92) {
                foodType = FoodTypes.SPEED;
            } else {
                foodType = FoodTypes.SLOW;
            }

            this.spawn(foodType, allSegments);
        }
    }
};

Food.prototype.checkCollision = function(snake) {
    if (!snake.alive) return null;

    var head = snake.getHead();

    for (var i = this.items.length - 1; i >= 0; i--) {
        var item = this.items[i];

        if (head.x === item.x && head.y === item.y) {
            var collected = this.items.splice(i, 1)[0];

            ParticleSystem.spawnEatEffect(
                item.x + this.gridSize / 2,
                item.y + this.gridSize / 2,
                item.type.color
            );

            return collected;
        }
    }

    return null;
};

Food.prototype.draw = function(ctx) {
    var self = this;
    var gs = this.gridSize;

    this.items.forEach(function(item) {
     var pulse = Math.sin(self.pulsePhase) * 0.15 + 1;
        var scale = item.scale * pulse;

        var size = (gs - 4) * scale;
        var offset = (gs - size) / 2;

        var x = item.x + offset;
        var y = item.y + offset;

        ctx.fillStyle = item.type.color;
        ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(size), Math.ceil(size));

        var innerSize = size * 0.6;
        var innerOffset = (size - innerSize) / 2;
        ctx.fillStyle = item.type.colorInner;
        ctx.fillRect(
            Math.floor(x + innerOffset),
            Math.floor(y + innerOffset),
            Math.ceil(innerSize),
            Math.ceil(innerSize)
        );

        if (Math.random() < 0.03) {
            ParticleSystem.spawnSparkle(
                item.x + gs / 2 + (Math.random() - 0.5) * gs,
                item.y + gs / 2
            );
        }
    });
};

Food.prototype.getOccupiedPositions = function() {
    return this.items.map(function(item) {
        return { x: item.x, y: item.y };
    });
};
               