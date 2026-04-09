
var Settings = (function() {
    var defaultSettings = {
        difficulty: 'normal',
        soundEnabled: true,
        particlesEnabled: true,
        colorScheme: 'default',
        gridSnap: true,
        autoRestart: false,
        ghostMode: false
    };
    
    var currentSettings = {};
    var settingsScreen = null;
    var isOpen = false;
    
    function init() {
        loadSettings();
        createSettingsScreen();
        bindSettingsEvents();
    }
    
    function loadSettings() {
        var saved = localStorage.getItem('snakeGameSettings');
        if (saved) {
            try {
                currentSettings = JSON.parse(saved);
            } catch (e) {
                currentSettings = Object.assign({}, defaultSettings);
            }
        } else {
            currentSettings = Object.assign({}, defaultSettings);
        }
    }
    
    function saveSettings() {
        localStorage.setItem('snakeGameSettings', JSON.stringify(currentSettings));
        applySettings();
    }
    
    function createSettingsScreen() {
        settingsScreen = document.createElement('div');
        settingsScreen.id = 'settings-screen';
        settingsScreen.className = 'overlay hidden';
        
        settingsScreen.innerHTML = `
            <div class="overlay-card settings-card">
                <div class="settings-header">
                    <h2>Settings</h2>
                    <button class="close-btn" id="settings-close">&times;</button>
                </div>
                
                <div class="settings-content">
                    <!-- Difficulty Section -->
                    <div class="settings-section">
                     <h3 class="section-title">Game Difficulty</h3>
                        <p class="section-description">Choose how fast the game moves</p>
                        
                        <div class="setting-group">
                            <label class="radio-option">
                                <input type="radio" name="difficulty" value="easy" id="difficulty-easy">
                                <span class="radio-label">
                                    <strong>Easy</strong>
                                    <span class="option-desc">Classic pace, good for learning</span>
                                </span>
                            </label>
                        </div>
                        
                        <div class="setting-group">
                            <label class="radio-option">
                                <input type="radio" name="difficulty" value="normal" id="difficulty-normal">
                                <span class="radio-label">
                                    <strong>Normal</strong>
                                    <span class="option-desc">Standard speed, recommended</span>
                                </span>
                            </label>
                        </div>
                        
                        <div class="setting-group">
                            <label class="radio-option">
                                <input type="radio" name="difficulty" value="hard" id="difficulty-hard">
                                <span class="radio-label">
                                    <strong>Hard</strong>
                                    <span class="option-desc">Fast and challenging</span>
                                </span>
                            </label>
                        </div>
                        
                        <div class="setting-group">
                            <label class="radio-option">
                                <input type="radio" name="difficulty" value="insane" id="difficulty-insane">
                                <span class="radio-label">
                                    <strong>Insane</strong>
                                    <span class="option-desc">Extreme speed, for experts</span>
                                </span>
                           </label>
                        </div>
                    </div>
                    
                    <!-- Visual Effects Section -->
                    <div class="settings-section">
                        <h3 class="section-title">Visual Effects</h3>
                        <p class="section-description">Toggle visual enhancements</p>
                        
                        <div class="setting-group">
                            <label class="toggle-option">
                                <input type="checkbox" id="particles-toggle">
                                <div class="toggle-switch">
                                    <span class="toggle-slider"></span>
                                </div>
                                <span class="toggle-label">Particle Effects</span>
                            </label>
                            <span class="setting-hint">Enable death and food particle animations</span>
                        </div>
                        
                        <div class="setting-group">
                            <label class="toggle-option">
                             <input type="checkbox" id="gridsnap-toggle">
                                <div class="toggle-switch">
                                    <span class="toggle-slider"></span>
                                </div>
                                <span class="toggle-label">Smooth Movement</span>
                            </label>
                            <span class="setting-hint">Interpolate snake movement for smoother animation</span>
                        </div>
                    </div>
                    
                    <!-- Audio Section -->
                    <div class="settings-section">
                        <h3 class="section-title">Audio</h3>
                        <p class="section-description">Manage sound settings</p>
                        
                        <div class="setting-group">
                            <label class="toggle-option">
                                <input type="checkbox" id="sound-toggle">
                                <div class="toggle-switch">
                                    <span class="toggle-slider"></span>
                                </div>
                                <span class="toggle-label">Sound Effects</span>
                            </label>
                            <span class="setting-hint">Enable game audio feedback</span>
                        </div>
                    </div>
                    
                 <!-- Gameplay Section -->
                    <div class="settings-section">
                        <h3 class="section-title">Gameplay</h3>
                        <p class="section-description">Adjust game behavior</p>
                        
                        <div class="setting-group">
                            <label class="toggle-option">
                                <input type="checkbox" id="autorestart-toggle">
                                <div class="toggle-switch">
                                    <span class="toggle-slider"></span>
                                </div>
                                <span class="toggle-label">Auto Restart</span>
                            </label>
                            <span class="setting-hint">Automatically restart when game ends</span>
                        </div>
                        
                        <div class="setting-group">
                            <label class="toggle-option">
                                <input type="checkbox" id="ghostmode-toggle">
                                <div class="toggle-switch">
                                 <span class="toggle-slider"></span>
                                </div>
                                <span class="toggle-label">Ghost Mode</span>
                            </label>
                            <span class="setting-hint">Pass through walls instead of dying</span>
                        </div>
                    </div>
                    
                    <!-- Color Scheme Section -->
                    <div class="settings-section">
                        <h3 class="section-title">Color Scheme</h3>
                        <p class="section-description">Choose your preferred visual style</p>
                        
                        <div class="color-scheme-grid">
                            <label class="color-option">
                                <input type="radio" name="colorScheme" value="default">
                                <div class="color-preview default-scheme">
                                    <span>Default</span>
                                </div>
                            </label>
                            
                            <label class="color-option">
                                <input type="radio" name="colorScheme" value="dark">
                                <div class="color-preview dark-scheme">
                                    <span>Dark</span>
                                </div>
                            </label>
                            
                            <label class="color-option">
                                <input type="radio" name="colorScheme" value="neon">
                                <div class="color-preview neon-scheme">
                                    <span>Neon</span>
                                </div>
                            </label>
                            
                            <label class="color-option">
                                <input type="radio" name="colorScheme" value="retro">
                                <div class="color-preview retro-scheme">
                                    <span>Retro</span>
                                </div>
                            </label>
                        </div>
                    </div>
                </div>
                
                <div class="settings-footer">
                    <button class="btn btn-primary" id="settings-reset">Reset to Defaults</button>
                    <button class="btn btn-secondary" id="settings-apply">Apply</button>
                </div>
            </div>
        `;
        
        var gameWrapper = document.getElementById('game-wrapper');
        gameWrapper.appendChild(settingsScreen);
    }
    
    function bindSettingsEvents() {
        document.getElementById('settings-close').addEventListener('click', closeSettings);
        document.getElementById('settings-apply').addEventListener('click', closeSettings);
        document.getElementById('settings-reset').addEventListener('click', resetToDefaults);
        
        ['easy', 'normal', 'hard', 'insane'].forEach(function(diff) {
            document.getElementById('difficulty-' + diff).addEventListener('change', function() {
                currentSettings.difficulty = diff;
                saveSettings();
            });
        });
        
        document.getElementById('particles-toggle').addEventListener('change', function() {
            currentSettings.particlesEnabled = this.checked;
            saveSettings();
        });
        
        document.getElementById('sound-toggle').addEventListener('change', function() {
            currentSettings.soundEnabled = this.checked;
            saveSettings();
        });
        
        document.getElementById('gridsnap-toggle').addEventListener('change', function() {
            currentSettings.gridSnap = this.checked;
            saveSettings();
        });
        
        document.getElementById('autorestart-toggle').addEventListener('change', function() {
            currentSettings.autoRestart = this.checked;
            saveSettings();
        });
        
        document.getElementById('ghostmode-toggle').addEventListener('change', function() {
            currentSettings.ghostMode = this.checked;
            saveSettings();
        });
        
        document.querySelectorAll('input[name="colorScheme"]').forEach(function(radio) {
            radio.addEventListener('change', function() {
                currentSettings.colorScheme = this.value;
                saveSettings();
                applyColorScheme(this.value);
            });
        });
    }
    
    function syncSettingsUI() {
        
        document.getElementById('difficulty-' + currentSettings.difficulty).checked = true;
        
        document.getElementById('particles-toggle').checked = currentSettings.particlesEnabled;
        document.getElementById('sound-toggle').checked = currentSettings.soundEnabled;
        document.getElementById('gridsnap-toggle').checked = currentSettings.gridSnap;
        document.getElementById('autorestart-toggle').checked = currentSettings.autoRestart;
        document.getElementById('ghostmode-toggle').checked = currentSettings.ghostMode;
        
        document.querySelector('input[name="colorScheme"][value="' + currentSettings.colorScheme + '"]').checked = true;
    }
    
    function openSettings() {
        if (!isOpen) {
            isOpen = true;
            syncSettingsUI();
            settingsScreen.classList.remove('hidden');
        }
    }
    
    function closeSettings() {
        if (isOpen) {
            isOpen = false;
            settingsScreen.classList.add('hidden');
        }
    }
    
    function toggleSettings() {
        isOpen ? closeSettings() : openSettings();
    }
    
    function resetToDefaults() {
        if (confirm('Are you sure you want to reset all settings to defaults? This cannot be undone.')) {
            currentSettings = Object.assign({}, defaultSettings);
            saveSettings();
            syncSettingsUI();
        }
    }
    
    function applySettings() {
        applyDifficulty();
        applyParticleSettings();
        applyColorScheme(currentSettings.colorScheme);
    }
    
    function applyDifficulty() {
        var speeds = {
            easy: 180,
            normal: 120,
            hard: 80,
            insane: 40
        };
        
        if (typeof Game !== 'undefined' && typeof Game.setUpdateInterval === 'function') {
            Game.setUpdateInterval(speeds[currentSettings.difficulty]);
        }
    }
    
    function applyParticleSettings() {
        if (!currentSettings.particlesEnabled && typeof ParticleSystem !== 'undefined') {
            ParticleSystem.disable();
        } else if (typeof ParticleSystem !== 'undefined') {
            ParticleSystem.enable();
        }
    }
    
    function applyColorScheme(scheme) {
        var root = document.documentElement;
        
        var schemes = {
            default: {
                '--primary-color': '#ee5d84',
                '--secondary-color': '#f78aa3',
                '--accent-color': '#db3a66',
                '--background-color': '#0a0e27',
                '--text-color': '#ffffff'
            },
            dark: {
                '--primary-color': '#999999',
                '--secondary-color': '#aaaaaa',
                '--accent-color': '#666666',
                '--background-color': '#1a1a1a',
                '--text-color': '#e0e0e0'
            },
            neon: {
                '--primary-color': '#00ff00',
                '--secondary-color': '#00cc00',
                '--accent-color': '#00aa00',
                '--background-color': '#000000',
                '--text-color': '#00ff00'
            },
            retro: {
                '--primary-color': '#ff0000',
                '--secondary-color': '#ffff00',
                '--accent-color': '#ff8800', 

                '--background-color': '#000033',
                '--text-color': '#ffffff'
            }
        };
        
        if (schemes[scheme]) {
            Object.keys(schemes[scheme]).forEach(function(key) {
                root.style.setProperty(key, schemes[scheme][key]);
            });
        }
    }
    
    function get(key) {
        return currentSettings[key];
    }
    
    return {
        init: init,
        openSettings: openSettings,
        closeSettings: closeSettings,
        toggleSettings: toggleSettings,
        get: get,
        getSoundEnabled: function() { return currentSettings.soundEnabled; },
        getParticlesEnabled: function() { return currentSettings.particlesEnabled; },
        getDifficulty: function() { return currentSettings.difficulty; },
        getGhostMode: function() { return currentSettings.ghostMode; },
        getAutoRestart: function() { return currentSettings.autoRestart; }
    };
})();