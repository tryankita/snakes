
const OnlineMultiplayer = (function() {
    const SUPABASE_URL = 'https://guftruhqlltwwajgynva.supabase.co';
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd1ZnRydWhxbGx0d3dhamd5bnZhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU3MzQ5NDAsImV4cCI6MjA5MTMxMDk0MH0.x-SHCIdQLB20-zdAO3zyqKgESI3eGEW5BoKu4QhrXQ8';

    let supabaseClient;
    let session = {
        id: null,
        role: null, // 'host' or 'guest'
        subscription: null,
        localPlayerId: null,
        processedInputs: 0
    };

    function init() {
        if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
            console.error('Supabase URL and Key are required!');
            return;
        }
        if (typeof window.supabase !== 'undefined') {
            supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        } else {
            console.error('Supabase library not loaded!');
        }
    }

    async function createMatch() {
        session.role = 'host';
        session.localPlayerId = 1;

        // Generate a random 4-digit code
        const matchCode = Math.floor(1000 + Math.random() * 9000).toString();

        const { data, error } = await supabaseClient
            .from('matches')
            .insert([{ id: matchCode }]).select().single();

        if (error) {
            console.error('Error creating match:', JSON.stringify(error, null, 2));
            UI.showError('Could not create a match. Please try again.');
            return null;
        }

        session.id = data.id;
        UI.showLobby(session.id);
        subscribeToMatch(session.id);
        return session;
    }

    async function joinMatch(matchId) {
        session.role = 'guest';
        session.localPlayerId = 2;

        const { data, error } = await supabaseClient
            .from('matches')
            .select('id, status')
            .eq('id', matchId)
            .single();

        if (error || !data) {
            console.error('Error joining match:', error);
            UI.showError('Match not found or could not be joined.');
            return null;
        }

        if (data.status !== 'waiting') {
            UI.showError('This match has already started or is finished.');
            return null;
        }

        const { error: updateError } = await supabaseClient
            .from('matches')
            .update({ status: 'active', guest_id: null })
            .eq('id', matchId);

        if (updateError) {
            console.error('Error updating match status:', updateError);
            UI.showError('Could not join the match.');
            return null;
        }

        session.id = matchId;
        Game.startOnline(session);
        subscribeToMatch(matchId);
        return session;
    }

    function subscribeToMatch(matchId) {
        if (session.subscription) {
            session.subscription.unsubscribe();
        }

        session.subscription = supabaseClient
            .channel('match_' + matchId)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'matches', filter: `id=eq.${matchId}` }, payload => {
                handleRealtimeUpdate(payload);
            })
            .on('broadcast', { event: 'input' }, payload => {
                if (session.role === 'host') {
                    Game.applyRemoteInput(payload.payload);
                }
            })
            .on('broadcast', { event: 'restart' }, payload => {
                if (session.role === 'host') {
                    restartMatch();
                }
            })
            .on('broadcast', { event: 'state_update' }, payload => {
                if (session.role === 'guest') {
                    Game.applyOnlineSnapshot(payload.payload);
                }
            })
            .subscribe((status) => {
               if (status === 'SUBSCRIBED') {
                   console.log('Subscribed to match channel.');
               }
            });
    }

    function handleRealtimeUpdate(payload) {
        if (payload.eventType === 'UPDATE') {
            const data = payload.new;
            if (session.role === 'host' && data.status === 'active' && !Game.isOnline()) {
                Game.startOnline(session);
            }
            
            if (session.role === 'guest' && data.status === 'active' && data.game_state === null && Game.isGameOver()) {
                Game.startOnline(session);
            }

            if (data.game_state) {
                if (session.role === 'guest') {
                    Game.applyOnlineSnapshot(data.game_state);
                }
            }
            
            if (data.inputs && session.role === 'host') {
                if (typeof session.processedInputs === 'undefined') session.processedInputs = 0;
                if (data.inputs.length < session.processedInputs) session.processedInputs = 0;
                for (let i = session.processedInputs; i < data.inputs.length; i++) {
                    const input = data.inputs[i];
                    if (input && input.playerId !== session.localPlayerId) {
                        Game.applyRemoteInput(input);
                    }
                }
                session.processedInputs = data.inputs.length;
            }

            if (data.status === 'finished' && Game.isOnline()) {
                if (session.role === 'guest') {
                    Game.applyRemoteGameOver(data.result);
                }
            }
        }
    }

    async function sendSnapshot(snapshot) {
        if (session.role !== 'host' || !session.id || !session.subscription) return;

        session.subscription.send({
            type: 'broadcast',
            event: 'state_update',
            payload: snapshot
        });
    }

    async function sendInput(input) {
        if (!session.id || !session.subscription) return;
        
        session.subscription.send({
            type: 'broadcast',
            event: 'input',
            payload: input
        });
        
        await supabaseClient.rpc('append_input', {
            match_id: session.id,
            new_input: input
        });
    }

    async function sendGameOver(result) {
        if (session.role !== 'host' || !session.id) return;

        await supabaseClient
            .from('matches')
            .update({ status: 'finished', result: result })
            .eq('id', session.id);
    }
    
    async function restartMatch() {
        if (!session.id) return;
        
        if (session.role === 'host') {
            const { error } = await supabaseClient
                .from('matches')
                .update({ status: 'active', game_state: null, inputs: [], result: null })
                .eq('id', session.id);

            if (!error) {
                Game.startOnline(session);
            }
        } else if (session.role === 'guest' && session.subscription) {
            session.subscription.send({
                type: 'broadcast',
                event: 'restart',
                payload: { request: true }
            });
        }
    }


    function cleanup() {
        if (session.subscription) {
            session.subscription.unsubscribe();
        }
        session = { id: null, role: null, subscription: null, localPlayerId: null, processedInputs: 0 };
    }

    document.addEventListener('DOMContentLoaded', init);

    return {
        createMatch,
        joinMatch,
        sendSnapshot,
        sendInput,
        sendGameOver,
        restartMatch,
        cleanup
    };
})();
