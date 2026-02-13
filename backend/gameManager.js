const { createDeck, shuffle, dealCards, findAceOfSpadesPlayer } = require('./deckUtils');

// Global Game State
let gameState = {
    hands: [[], [], [], []],
    turn: -1,
    pile: [],
    led: null,
    bhabhi: null,
    isFirstTurn: true,
    players: [null, null, null, null], // Socket IDs
    playerProfiles: [null, null, null, null], // { name, emoji }
    gameActive: false,
    message: "Waiting for players..."
};

// Reset Game
const initGame = () => {
    const deck = shuffle(createDeck());
    const hands = dealCards(deck);
    const starter = findAceOfSpadesPlayer(hands);

    gameState.hands = hands;
    gameState.turn = starter;
    gameState.pile = [];
    gameState.led = null;
    gameState.bhabhi = null;
    gameState.isFirstTurn = true;
    gameState.gameActive = true;
    gameState.message = `Player ${starter + 1} starts with Ace of Spades`;

    return gameState;
};

const updatePlayerProfile = (pIdx, profile) => {
    gameState.playerProfiles[pIdx] = profile;
    return gameState;
};

// Helper to get name
const getPName = (idx) => {
    if (gameState.playerProfiles[idx] && gameState.playerProfiles[idx].name) {
        return gameState.playerProfiles[idx].name;
    }
    return `Player ${idx + 1}`;
};

const handlePlay = (playerIdx, card) => {
    // Validation
    if (!gameState.gameActive) return { success: false, error: "Game not active" };
    if (playerIdx !== gameState.turn) return { success: false, error: "Not your turn" };

    // Check if card exists in hand
    const hand = gameState.hands[playerIdx];
    const cardIdx = hand.findIndex(c => c.id === card.id);
    if (cardIdx === -1) return { success: false, error: "Card not in hand" };

    // Ace of Spades First Turn Rule
    if (gameState.isFirstTurn) {
        if (card.rank !== "A" || card.suit !== "SPADES") {
            return { success: false, error: "Must play Ace of Spades" };
        }
        gameState.isFirstTurn = false;
    }

    // Follow Suit Rule
    if (gameState.led) {
        const hasSuit = hand.some(c => c.suit === gameState.led);
        if (hasSuit && card.suit !== gameState.led) {
            return { success: false, error: "Must follow suit" };
        }
    }

    // EXECUTE PLAY
    // Remove card from hand
    gameState.hands[playerIdx].splice(cardIdx, 1);

    // Determines if Thoka or Normal Play
    const isThoka = gameState.led && card.suit !== gameState.led;

    // Add to pile
    gameState.pile.push({ pIdx: playerIdx, card });

    if (isThoka) {
        return handleThoka(gameState.led);
    } else {
        if (gameState.pile.length === 1) gameState.led = card.suit;

        // Active players check
        const activePlayers = gameState.hands.filter(h => h.length > 0).length;

        if (gameState.pile.length < activePlayers && gameState.pile.length < 4) {
            // Next Turn
            moveToNextTurn(playerIdx);
            return { success: true, type: "NEXT_TURN", state: gameState };
        } else {
            // Round End
            return handleRoundEnd();
        }
    }
};

const moveToNextTurn = (currentIdx) => {
    let next = (currentIdx + 1) % 4;
    let count = 0;
    while (gameState.hands[next].length === 0 && count < 4) {
        next = (next + 1) % 4;
        count++;
    }
    gameState.turn = next;
    const nextName = getPName(next);
    gameState.message = `${nextName}'s Turn`;
};

const handleThoka = (leadSuit) => {
    const matching = gameState.pile.filter(p => p.card.suit === leadSuit);
    // Highest card of lead suit gets penalty
    const penaltyPlayer = matching.reduce(
        (m, c) => (c.card.value >= m.card.value ? c : m),
        matching[0]
    );

    // Give pile to penalty player
    const pileCards = gameState.pile.map(p => p.card);
    gameState.hands[penaltyPlayer.pIdx].push(...pileCards);

    // Reset Round
    gameState.pile = [];
    gameState.led = null;
    gameState.turn = penaltyPlayer.pIdx;
    const pName = getPName(penaltyPlayer.pIdx);
    gameState.message = `${pName} takes the cards (THOKA)`;

    return { success: true, type: "THOKA", state: gameState };
};

const handleRoundEnd = () => {
    // Determine Winner of Round (Highest of Led Suit)
    const matching = gameState.pile.filter(p => p.card.suit === gameState.led);
    const win = matching.reduce(
        (m, c) => (c.card.value > m.card.value ? c : m),
        matching[0]
    );

    // Clear Pile
    gameState.pile = [];
    gameState.led = null;

    // Check Bhabhi (Game End)
    const playersWithCards = gameState.hands.map((h, i) => ({ idx: i, count: h.length }));
    const remaining = playersWithCards.filter(p => p.count > 0);

    if (remaining.length === 1) {
        const loserIdx = remaining[0].idx;
        const loserName = getPName(loserIdx);
        gameState.bhabhi = loserName;
        gameState.turn = -1;
        gameState.gameActive = false;
        gameState.message = `GAME OVER - ${loserName} is BHABHI`;
        return { success: true, type: "GAME_OVER", state: gameState };
    }

    // Set winner as next turn
    let next = win.pIdx;
    let safety = 0;
    while (gameState.hands[next].length === 0 && safety < 4) {
        next = (next + 1) % 4;
        safety++;
    }
    gameState.turn = next;
    const wName = getPName(next);
    gameState.message = `${wName} won the round`;

    return { success: true, type: "ROUND_END", state: gameState };
};

// Helper: Sanitize state for client (hide other players' cards)
const getPublicState = (playerIdx) => {
    // Clone state
    const publicState = JSON.parse(JSON.stringify(gameState));

    // Hide hands of others -> Just show count
    publicState.hands = publicState.hands.map((hand, idx) => {
        if (idx === playerIdx) return hand; // Show own cards
        return hand.map(c => ({ id: 'hidden', suit: 'BACK', rank: '', value: 0 })); // Mask others
        // actually existing front-end just expects array length for others usually, but let's keep structure
    });

    return publicState;
};

module.exports = {
    gameState,
    initGame,
    handlePlay,
    getPublicState,
    updatePlayerProfile
};
