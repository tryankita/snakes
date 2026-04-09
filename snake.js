
function Snake(config) {
    this.gridSize = config.gridSize || 20;
    this.color = config.color || '#ee5d84';
    this.colorLight = config.colorLight || '#f78aa3';
    this.colorDark = config.colorDark || '#db3a66';
    this.playerId = config.playerId || 1;
    
    this.controls = config.controls || {
        up: 'ArrowUp',
        down: 'ArrowDown',
        left: 'ArrowLeft',
        right: 'ArrowRight'
    };
    
    this.reset(config.startX, config.startY, config.startDir);
}

Snake.prototype.reset = function(startX, startY, startDir) {
    var x = startX || 5;
    var y = startY || 5;
    
    var dx = startDir ? startDir.x : 1;
    var dy = startDir ? startDir.y : 0;
    
    this.segments = [
        { x: x * this.gridSize, y: y * this.gridSize },
        { x: (x - dx) * this.gridSize, y: (y - dy) * this.gridSize },
        { x: (x - 2*dx) * this.gridSize, y: (y - 2*dy) * this.gridSize }
    ];
    
    this.direction = startDir || { x: 1, y: 0 };
    this.nextDirection = { x: this.direction.x, y: this.direction.y };
    this.growing = 0;
    this.alive = true;
    this.hasMoved = true;
    this.score = 0;
    
    this.visualSegments = this.segments.map(function(seg) {
        return { x: seg.x, y: seg.y };
    });
};

Snake.prototype.handleInput = function(key) {
    if (!this.alive) return;
    
    var newDir = null;
    
    if (key === this.controls.up && this.direction.y !== 1) {
        newDir = { x: 0, y: -1 };
    } else if (key === this.controls.down && this.direction.y !== -1) {
        newDir = { x: 0, y: 1 };
    } else if (key === this.controls.left && this.direction.x !== 1) {
        newDir = { x: -1, y: 0 };
    } else if (key === this.controls.right && this.direction.x !== -1) {
        newDir = { x: 1, y: 0 };
    }
    
    if (newDir) {
        this.hasMoved = true;
        this.nextDirection = newDir;
    }
};

Snake.prototype.update = function(bounds) {
    if (!this.alive) return;
    
    this.direction = { x: this.nextDirection.x, y: this.nextDirection.y };
    
    var head = this.segments[0];
    var newHead = {
        x: head.x + this.direction.x * this.gridSize,
        y: head.y + this.direction.y * this.gridSize
    };
    
    this.segments.unshift(newHead);
    
    if (this.growing > 0) {
        this.growing--;
    } else {
        this.segments.pop();
    }
    
    this.updateVisuals();
    
    if (this.checkWallCollision(bounds) || this.checkSelfCollision()) {
        this.die();
        return false;
    }
    
    return true;
};

Snake.prototype.updateVisuals = function() {
    var lerpFactor = 0.7; // Increased to fix "input lag" feel

    while (this.visualSegments.length < this.segments.length) {
        var last = this.segments[this.segments.length - 1];
        this.visualSegments.push({ x: last.x, y: last.y });
    }
    
    while (this.visualSegments.length > this.segments.length) {
        this.visualSegments.pop();
    }
    
    for (var i = 0; i < this.segments.length; i++) {
        var target = this.segments[i];
        var visual = this.visualSegments[i];
        
        if (Math.abs(target.x - visual.x) > this.gridSize * 2) visual.x = target.x;
        if (Math.abs(target.y - visual.y) > this.gridSize * 2) visual.y = target.y;
        
        visual.x += (target.x - visual.x) * lerpFactor;
        visual.y += (target.y - visual.y) * lerpFactor;
    }
};

Snake.prototype.checkWallCollision = function(bounds) {
    var head = this.segments[0];
    if (head.x < 0) head.x = bounds.width - this.gridSize;
    else if (head.x >= bounds.width) head.x = 0;
    
    if (head.y < 0) head.y = bounds.height - this.gridSize;
    else if (head.y >= bounds.height) head.y = 0;
    
    return false;
};

Snake.prototype.checkSelfCollision = function() {
    var head = this.segments[0];
    
    for (var i = 1; i < this.segments.length; i++) {
        if (head.x === this.segments[i].x && head.y === this.segments[i].y) {
            return true;
        }
    }
    return false;
};

Snake.prototype.checkCollisionWith = function(otherSnake) {
    if (!this.alive || !otherSnake.alive) return false;
    
    var head = this.segments[0];
    
    for (var i = 0; i < otherSnake.segments.length; i++) {
        var seg = otherSnake.segments[i];
        if (head.x === seg.x && head.y === seg.y) {
            return true;
        }
    }
    return false;
};

Snake.prototype.grow = function(amount) {
    this.growing += amount || 1;
};

Snake.prototype.die = function() {
    this.alive = false;
    ParticleSystem.spawnDeathEffect(this.segments, this.color);
};

Snake.prototype.getHead = function() {
    return this.segments[0];
};

Snake.prototype.draw = function(ctx) {
    var self = this;
    var gs = this.gridSize;
    var padding = 2;
    
    this.visualSegments.forEach(function(seg, index) {
        var x = Math.round(seg.x) + padding;
        var y = Math.round(seg.y) + padding;
        var size = gs - padding * 2;
        
        if (index === 0) {
            ctx.fillStyle = self.alive ? self.colorLight : '#999';
            ctx.fillRect(x, y, size, size);
            
            ctx.fillStyle = self.alive ? self.color : '#777';
            ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
            
            self.drawEyes(ctx, seg, size, padding);
        } else {
            var brightness = 1 - (index / self.visualSegments.length) * 0.3;
            ctx.fillStyle = self.alive ? self.adjustBrightness(self.color, brightness) : '#888';
            ctx.fillRect(x, y, size, size);
            
            ctx.fillStyle = self.alive ? self.adjustBrightness(self.colorDark, brightness) : '#666';
            ctx.fillRect(x + 2, y + 2, size - 4, size - 4);
        }
    });
};

Snake.prototype.drawEyes = function(ctx, headSeg, size, padding) {
    if (!this.alive) return;
    
    var x = Math.round(headSeg.x) + padding;
    var y = Math.round(headSeg.y) + padding;
    var eyeSize = 4;
    var pupilSize = 2;
    
    var eyeOffset = { x: 0, y: 0 };
    if (this.direction.x === 1) eyeOffset = { x: 6, y: 3 };
    else if (this.direction.x === -1) eyeOffset = { x: 2, y: 3 };
    else if (this.direction.y === 1) eyeOffset = { x: 3, y: 6 };
    else if (this.direction.y === -1) eyeOffset = { x: 3, y: 2 };
    
    var eyeSpacing = this.direction.x !== 0 ? 0 : 6;
    var eyeSpacingV = this.direction.y !== 0 ? 0 : 6;
    
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + eyeOffset.x, y + eyeOffset.y, eyeSize, eyeSize);
    ctx.fillRect(x + eyeOffset.x + eyeSpacing, y + eyeOffset.y + eyeSpacingV, eyeSize, eyeSize);
    
    ctx.fillStyle = '#333';
    var px = eyeOffset.x + 1 + (this.direction.x > 0 ? 1 : 0);
    var py = eyeOffset.y + 1 + (this.direction.y > 0 ? 1 : 0);
    ctx.fillRect(x + px, y + py, pupilSize, pupilSize);
    ctx.fillRect(x + px + eyeSpacing, y + py + eyeSpacingV, pupilSize, pupilSize);
};

Snake.prototype.adjustBrightness = function(hex, factor) {
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    
    r = Math.round(r * factor);
    g = Math.round(g * factor);
    b = Math.round(b * factor);
    
    return '#' + 
        r.toString(16).padStart(2, '0') +
        g.toString(16).padStart(2, '0') +
        b.toString(16).padStart(2, '0');
};