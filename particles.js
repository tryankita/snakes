
var ParticleSystem = (function() {
    var particles = [];
    var particlesEnabled = true;
    
    function Particle(x, y, config) {
        this.x = x;
        this.y = y;
        this.vx = config.vx || (Math.random() - 0.5) * 4;
        this.vy = config.vy || (Math.random() - 0.5) * 4;
        this.size = config.size || 4;
        this.color = config.color || '#f78aa3';
        this.life = config.life || 1;
        this.decay = config.decay || 0.02;
        this.gravity = config.gravity || 0;
        this.shrink = config.shrink !== false;
    }
    
    Particle.prototype.update = function() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += this.gravity;
        this.life -= this.decay;
        
        if (this.shrink) {
            this.size *= 0.96;
        }
        
        return this.life > 0 && this.size > 0.5;
    };
    
    Particle.prototype.draw = function(ctx) {
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        
        var halfSize = this.size / 2;
        ctx.fillRect(
            Math.floor(this.x - halfSize),
            Math.floor(this.y - halfSize),
            Math.ceil(this.size),
            Math.ceil(this.size)
        );
        
        ctx.globalAlpha = 1;
    };
    
    function spawnEatEffect(x, y, color) {
        if (!particlesEnabled) return;
        var count = 8;
        var baseColor = color || '#f78aa3';
        
        for (var i = 0; i < count; i++) {
            var angle = (Math.PI * 2 / count) * i;
            var speed = 2 + Math.random() * 2;
            
            particles.push(new Particle(x, y, {
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 3 + Math.random() * 3,
                color: baseColor,
                life: 0.8,
                decay: 0.03
            }));
        }
    }
    
    function spawnDeathEffect(segments, color) {
        if (!particlesEnabled) return;
        var baseColor = color || '#ee5d84';
        
        segments.forEach(function(seg) {
            for (var i = 0; i < 4; i++) {
                particles.push(new Particle(seg.x, seg.y, {
                    vx: (Math.random() - 0.5) * 6,
                    vy: (Math.random() - 0.5) * 6,
                    size: 4 + Math.random() * 4,
                    color: baseColor,
                    life: 1,
                    decay: 0.015,
                    gravity: 0.15
                }));
            }
        });
    }
    
    function spawnSparkle(x, y) {
        if (!particlesEnabled) return;
        particles.push(new Particle(x, y, {
            vx: 0,
            vy: -0.5,
            size: 2 + Math.random() * 2,
            color: '#fff',
            life: 0.6,
            decay: 0.01,
            shrink: true
        }));
    }
    
    function update() {
        particles = particles.filter(function(p) {
            return p.update();
        });
    }
    function draw(ctx) {
        if (!particlesEnabled) return;
        particles.forEach(function(p) {
            p.draw(ctx);
        });
    }
    
    function clear() {
        particles = [];
    }

    function enable() {
        particlesEnabled = true;
    }

    function disable() {
        particlesEnabled = false;
        clear();
    }
    
    return {
        spawnEatEffect: spawnEatEffect,
        spawnDeathEffect: spawnDeathEffect,
        spawnSparkle: spawnSparkle,
        update: update,
        draw: draw,
        clear: clear,
        enable: enable,
        disable: disable
    };
})();