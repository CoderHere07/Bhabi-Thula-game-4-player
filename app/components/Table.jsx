import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Home, LogOut, Trophy } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View
} from "react-native";
import Card from "./Card.jsx";
import PlayerHand from "./PlayerHand.jsx";

import {
  Alert
} from "react-native";
import io from "socket.io-client";

// Replace with your local IP address for LAN multiplayer
// e.g., "http://192.168.1.8:3000"
const SERVER_URL = "http://192.168.1.10:3000";

const Table = ({ userProfile = { name: "Player", emoji: "👤" } }) => {
  const router = useRouter();
  const { width, height } = useWindowDimensions();

  const [socket, setSocket] = useState(null);
  const [myPlayerIdx, setMyPlayerIdx] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const newSocket = io(SERVER_URL);
    setSocket(newSocket);

    newSocket.on("connect", () => {
      console.log("Connected to server");
      setConnected(true);
    });

    newSocket.on("player_idx", (idx) => {
      console.log("Assigned Player Index:", idx);
      setMyPlayerIdx(idx);
    });

    newSocket.on("gameState", (state) => {
      setGameState(state);
    });

    newSocket.on("error", (msg) => {
      Alert.alert("Error", msg);
    });

    newSocket.on("disconnect", () => {
      setConnected(false);
      Alert.alert("Disconnected", "Connection to server lost");
    });

    return () => newSocket.close();
  }, []);

  // Sync Profile when Connected
  useEffect(() => {
    if (socket && connected && userProfile) {
      console.log("Syncing Profile:", userProfile);
      socket.emit("joinGame", userProfile);
    }
  }, [socket, connected, userProfile]);

  const play = (card) => {
    if (socket && gameState?.turn === myPlayerIdx) {
      socket.emit("playCard", card);
    }
  };

  if (!gameState) {
    return (
      <View style={[styles.cnt, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={{ color: "white", fontSize: 20 }}>Connecting to Server...</Text>
        <Text style={{ color: "#fbbf24", marginTop: 10 }}>{connected ? "Waiting for players..." : "Connecting..."}</Text>
      </View>
    );
  }

  const { hands, turn, pile, led, bhabhi, message, players } = gameState;
  const myHand = myPlayerIdx !== null ? hands[myPlayerIdx] : [];

  // Dynamic styles based on screen size
  const isDesktop = width > 768;
  const tableWidth = isDesktop ? Math.min(width * 0.7, 800) : width * 0.95;
  const tableHeight = isDesktop ? Math.min(height * 0.4, 400) : height * 0.35;

  return (
    <View style={styles.cnt}>
      <LinearGradient
        colors={["#064e3b", "#022c22"]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.logo}>
            BHABHI <Text style={{ color: "#fbbf24" }}>ULTIMATE</Text>
          </Text>
          <Text style={styles.subHeader}>
            {myPlayerIdx !== null ? `You are Player ${myPlayerIdx + 1}` : "Spectating"}
          </Text>
        </View>
        <TouchableOpacity
          style={{ position: 'absolute', top: 50, right: 20, zIndex: 10 }}
          onPress={() => router.replace("/")}
        >
          <LogOut color="#fbbf24" size={24} />
        </TouchableOpacity>

        <View style={styles.mainArea}>
          <View style={styles.tableSection}>
            <View
              style={[
                styles.tableOval,
                {
                  width: tableWidth,
                  height: tableHeight,
                  borderRadius: tableWidth / 2,
                },
              ]}
            >
              <LinearGradient
                colors={["#059669", "#065f46", "#047857"]}
                style={[styles.tableInner, { borderRadius: tableWidth / 2 }]}
              />
              <View style={styles.tableTexture} />

              {/* Render Players relative to "Me" at bottom (0) */}
              {/* If I am P1 (idx 0), Top is P3 (idx 2), Left is P2 (idx 1), Right is P4 (idx 3) */}

              {/* 
                 Mapping logic: 
                 Me = myPlayerIdx
                 Left = (Me + 1) % 4
                 Top = (Me + 2) % 4
                 Right = (Me + 3) % 4
              */}

              {/* Top Player */}
              <View style={styles.bot2Container}>
                {renderP((myPlayerIdx + 2) % 4, gameState)}
              </View>
              {/* Left Player */}
              <View style={styles.bot1Container}>
                {renderP((myPlayerIdx + 1) % 4, gameState)}
              </View>
              {/* Right Player */}
              <View style={styles.bot3Container}>
                {renderP((myPlayerIdx + 3) % 4, gameState)}
              </View>
              {/* Me (Bottom) */}
              <View style={styles.playerContainer}>
                {renderP(myPlayerIdx, gameState, true)}
              </View>

              {/* Center Pile */}
              <View style={styles.centerPile}>
                <View style={styles.pileShadow} />
                {pile.map((it, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.pCard,
                      {
                        transform: [
                          { rotate: `${idx * 30 - 45}deg` },
                          { scale: 0.85 },
                        ],
                      },
                    ]}
                  >
                    <Card card={it.card} disabled />
                  </View>
                ))}
              </View>
            </View>
          </View>

          {/* Player Section */}
          <View style={styles.playerCardsSection}>
            <PlayerHand
              cards={myHand}
              onCardPress={play}
              isTurn={turn === myPlayerIdx}
              ledSuit={led}
            />
          </View>

          {/* Win / Bhabhi Overlay */}
          {bhabhi && (
            <View style={styles.over}>
              <View style={styles.modal}>
                <Trophy size={60} color="#fbbf24" style={styles.modalTrophy} />
                <Text style={styles.modalTitle}>GAME OVER</Text>
                <Text style={styles.modalMsg}>{`${bhabhi}\nIS BHABHI!`}</Text>

                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    onPress={() => router.replace("/")}
                    style={[styles.modalBtn, styles.modalBtnSecondary]}
                  >
                    <View style={styles.modalBtnGradSecondary}>
                      <Home color="#FFF" size={20} />
                      <Text style={styles.modalBtnTextSecondary}>
                        EXIT
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        </View>

        {/* Message display */}
        {message && !bhabhi && (
          <View style={styles.messageContainer}>
            <Text style={styles.messageText}>{message}</Text>
          </View>
        )}
      </SafeAreaView>
    </View>
  );

  function renderP(pIdx, state, isMe = false) {
    if (pIdx === null || pIdx === undefined) return null;
    const handSize = state.hands[pIdx]?.length || 0;
    const isTurn = state.turn === pIdx;
    const isConnected = state.players[pIdx] !== null;

    // Get Profile Info
    const profile = state.playerProfiles?.[pIdx] || {};
    let dispName = profile.name || `Player ${pIdx + 1}`;
    if (isMe) dispName += " (You)";

    const emoji = profile.emoji || (isConnected ? "👤" : "🔌");

    return (
      <Avatar
        active={isTurn}
        label={dispName}
        cards={handSize}
        isPlayer={isMe}
        emoji={emoji}
      />
    );
  }
};

const Avatar = ({ active, label, cards, isPlayer, emoji }) => {
  const bgColor = isPlayer ? "#3b82f6" : "#64748b";
  return (
    <View style={styles.avatarWrapper}>
      <View
        style={[
          styles.ava,
          active && styles.avaActive,
          { backgroundColor: bgColor },
        ]}
      >
        <Text style={styles.avaEmoji}>{emoji || (isPlayer ? "👤" : "👤")}</Text>
      </View>
      <View style={styles.avaMeta}>
        <Text style={styles.avaLabel} numberOfLines={1}>
          {label}
        </Text>
        <View style={[styles.avaBadge, active && styles.avaBadgeActive]}>
          <Text style={styles.avaBadgeTxt}>{cards}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cnt: { flex: 1 },
  safe: { flex: 1 },
  header: { paddingVertical: 15, alignItems: "center" },
  logo: {
    color: "#FFF",
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: 6,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowRadius: 10,
    textShadowOffset: { width: 0, height: 2 },
  },

  mainArea: {
    flex: 1,
    paddingHorizontal: 10,
  },
  tableSection: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  tableOval: {
    backgroundColor: "#064e3b",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    elevation: 30,
    shadowColor: "#000",
    shadowOpacity: 0.6,
    shadowRadius: 20,
    borderWidth: 10,
    borderColor: "#1e293b",
  },
  tableInner: {
    ...StyleSheet.absoluteFillObject,
    margin: 2,
  },
  tableTexture: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.1,
    backgroundColor: "transparent",
  },

  bot2Container: { position: "absolute", top: -50 },
  bot1Container: { position: "absolute", left: -40, top: "40%" },
  bot3Container: { position: "absolute", right: -40, top: "40%" },
  playerContainer: { position: "absolute", bottom: -52 }, // Precise on 10px border

  playerCardsSection: {
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 10,
  },

  centerPile: {
    width: 140,
    height: 140,
    justifyContent: "center",
    alignItems: "center",
  },
  //pileShadow: { width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(0,0,0,0.3)', position: 'absolute' },
  pCard: { position: "absolute" },

  messageContainer: {
    position: "absolute",
    top: 80,
    alignSelf: "center",
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: "rgba(0,0,0,0.7)",
    borderRadius: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    zIndex: 100,
  },
  messageText: {
    color: "#fbbf24",
    fontSize: 14,
    fontWeight: "bold",
    textAlign: "center",
  },

  avatarWrapper: { alignItems: "center", width: 80 },
  ava: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "transparent",
  },
  avaActive: { borderColor: "#fbbf24" },
  avaEmoji: { fontSize: 32 },
  avaMeta: { alignItems: "center", marginTop: 5 },
  avaLabel: { color: "#f8fafc", fontSize: 12, fontWeight: "700" },
  avaBadge: {
    backgroundColor: "#475569",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 4,
  },
  avaBadgeActive: { backgroundColor: "#fbbf24" },
  avaBadgeTxt: { color: "#FFF", fontSize: 11, fontWeight: "800" },

  over: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.85)",
  },
  modal: {
    width: "85%",
    maxWidth: 400,
    backgroundColor: "#1e293b",
    borderRadius: 30,
    padding: 30,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    shadowColor: "#fbbf24",
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 20,
  },
  modalTrophy: { marginBottom: 15 },
  modalTitle: {
    color: "#94a3b8",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 3,
    marginBottom: 5,
  },
  modalMsg: {
    color: "#fbbf24",
    fontSize: 28,
    fontWeight: "900",
    textAlign: "center",
    marginBottom: 30,
    letterSpacing: 1,
  },
  modalButtons: { width: "100%", gap: 15 },
  modalBtn: { borderRadius: 15, overflow: "hidden" },
  modalBtnGrad: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 15,
    gap: 10,
  },
  modalBtnText: { color: "#000", fontWeight: "900", fontSize: 16 },
  modalBtnSecondary: { borderWidth: 1, borderColor: "#334155" },
  modalBtnGradSecondary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 15,
    gap: 10,
    backgroundColor: "#0f172a",
  },
  modalBtnTextSecondary: { color: "#FFF", fontWeight: "800", fontSize: 16 },
});

export default Table;
