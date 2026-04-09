
var UI = (function() {
    var elements = {};
    var highScores = { single: 0, multi: [0, 0] };
    
    function init() {
        elements = {
            startScreen: document.getElementById('start-screen'),
            pauseScreen: document.getElementById('pause-screen'),
            gameoverScreen: document.getElementById('gameover-screen'),
            
            onlineScreen: document.getElementById('online-screen'),
            lobbyScreen: document.getElementById('lobby-screen'),
            
            btnSingle: document.getElementById('btn-single'),
            btnMulti: document.getElementById('btn-multi'),
            btnOnline: document.getElementById('btn-online'),
            btnCreateMatch: document.getElementById('btn-create-match'),
            btnJoinMatch: document.getElementById('btn-join-match'),
            inputMatchId: document.getElementById('input-match-id'),
            btnOnlineBack: document.getElementById('btn-online-back'),
            btnLobbyBack: document.getElementById('btn-lobby-back'),
            lobbyCodeDisplay: document.getElementById('lobby-code-display'),

            btnResume: document.getElementById('btn-resume'),
            btnRestart: document.getElementById('btn-restart'),
            btnQuit: document.getElementById('btn-quit'),
            btnPlayAgain: document.getElementById('btn-play-again'),
            btnMenu: document.getElementById('btn-menu'),

            scorePanel: document.getElementById('score-panel'),
            scoreP1: document.getElementById('score-p1'),
            scoreP2: document.getElementById('score-p2'),
            scoreBoxP2: document.querySelector('.score-box.player-two'),

            finalScore: document.getElementById('final-score'),
            highScore: document.getElementById('high-score'),
            gameoverTitle: document.getElementById('gameover-title'),
            
            gameContainer: document.getElementById('game-container')
        };
        
        loadHighScores();
        bindEvents();
    }
    
    function bindEvents() {
        elements.btnSingle.addEventListener('click', function() {
            Game.start(1);
        });
        
        elements.btnMulti.addEventListener('click', function() {
            Game.start(2);
        });

        elements.btnOnline.addEventListener('click', showOnlineScreen);

        elements.btnCreateMatch.addEventListener('click', function() {
            OnlineMultiplayer.createMatch();
        });

        elements.btnJoinMatch.addEventListener('click', function() {
            var matchId = elements.inputMatchId.value.trim();
            if (matchId) {
                OnlineMultiplayer.joinMatch(matchId);
            }
        });

        elements.btnOnlineBack.addEventListener('click', showStartScreen);
        elements.btnLobbyBack.addEventListener('click', function() {
            OnlineMultiplayer.cleanup();
            showOnlineScreen();
        });
        
        elements.btnResume.addEventListener('click', function() {
            Game.resume();
        });
        
        elements.btnRestart.addEventListener('click', function() {
            Game.restart();
        if (typeof OnlineMultiplayer !== 'undefined') {
            OnlineMultiplayer.cleanup();
        }
        });
        
        elements.btnQuit.addEventListener('click', function() {
            showStartScreen();
        });
        
        elements.btnPlayAgain.addEventListener('click', function() {
            Game.restart();
        });
        
        elements.btnMenu.addEventListener('click', function() {
            showStartScreen();
        });
    }
    
    function showStartScreen() {
        hideAllOverlays();
        elements.startScreen.classList.remove('hidden');
        elements.scoreBoxP2.classList.add('hidden');
        if (elements.scorePanel) {
            elements.scorePanel.classList.add('hidden');
        }
    }
    
    function hideStartScreen() {
        elements.startScreen.classList.add('hidden');
    }
    
    function showPauseScreen() {
        elements.pauseScreen.classList.remove('hidden');
    }
    
    function hidePauseScreen() {
        elements.pauseScreen.classList.add('hidden');
    }
    
    function showGameOver(scores, playerCount, winner) {
        elements.gameoverScreen.classList.remove('hidden');
        
        if (playerCount === 1) {
            elements.finalScore.textContent = scores[0];
            
            if (scores[0] > highScores.single) {
                highScores.single = scores[0];
                saveHighScores();
            }
            elements.highScore.textContent = highScores.single;
            elements.gameoverTitle.textContent = 'Game Over';
        } else {
            if (winner === 0) {
                elements.gameoverTitle.textContent = "It's a Draw!";
                elements.finalScore.textContent = scores[0] + ' - ' + scores[1];
            } else {
                elements.gameoverTitle.textContent = 'Player ' + winner + ' Wins!';
                elements.finalScore.textContent = scores[winner - 1];
            }
            
            elements.highScore.parentElement.style.display = 'none';
        }
    }
    
    function hideGameOver() {
        elements.gameoverScreen.classList.add('hidden');
        elements.highScore.parentElement.style.display = '';
    }
    
    function hideAllOverlays() {
        elements.onlineScreen.classList.add('hidden');
        elements.lobbyScreen.classList.add('hidden');
        elements.startScreen.classList.add('hidden');
        elements.pauseScreen.classList.add('hidden');
        elements.gameoverScreen.classList.add('hidden');
    }
    
    function updateScore(player, score) {
        if (player === 1) {
            elements.scoreP1.textContent = score;
        } else if (player === 2) {
            elements.scoreP2.textContent = score;
        }
    }
    
    function setMultiplayerMode(enabled) {
        if (elements.scorePanel) {
            elements.scorePanel.classList.remove('hidden');
        }
        if (enabled) {
            elements.scoreBoxP2.classList.remove('hidden');
        } else {
            elements.scoreBoxP2.classList.add('hidden');
        }
    }
    
    function resetScores() {
        elements.scoreP1.textContent = '0';
        elements.scoreP2.textContent = '0';
    }
    
    function shakeScreen() {
        elements.gameContainer.classList.add('shake');
        setTimeout(function() {
            elements.gameContainer.classList.remove('shake');
        }, 400);
    }

    function showOnlineScreen() {
        hideAllOverlays();
        elements.onlineScreen.classList.remove('hidden');
    }

    function showLobby(matchId) {
        hideAllOverlays();
        elements.lobbyScreen.classList.remove('hidden');
        elements.lobbyCodeDisplay.textContent = matchId;
    }

    function showError(message) {
        alert(message); // Simple error display
    }
    
    function loadHighScores() {
        try {
            var saved = localStorage.getItem('pixelSnakesHighScores');
            if (saved) {
                highScores = JSON.parse(saved);
            }
        } catch (e) {
            
        }
    }
    
    function saveHighScores() {
        try {
            localStorage.setItem('pixelSnakesHighScores', JSON.stringify(highScores));
        } catch (e) {
            
        }
    }
    
    return {
        init: init,
        showStartScreen: showStartScreen,
        hideStartScreen: hideStartScreen,
        showPauseScreen: showPauseScreen,
        hidePauseScreen: hidePauseScreen,
        showGameOver: showGameOver,
        hideGameOver: hideGameOver,
        hideAllOverlays: hideAllOverlays,
        updateScore: updateScore,
        setMultiplayerMode: setMultiplayerMode,
        resetScores: resetScores,
        shakeScreen: shakeScreen,
        showOnlineScreen: showOnlineScreen,
        showLobby: showLobby,
        showError: showError
    };
})();