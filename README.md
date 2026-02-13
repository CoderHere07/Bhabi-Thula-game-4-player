# Bhabhi Ultimate 🃏

Bhabhi Ultimate is a multiplayer tactical card game built with React Native (Expo) and Node.js (Socket.io). 

## 🎮 The Game
"Bhabhi" is a popular South Asian card game where the goal is to get rid of all your cards. The last player left with cards is declared the "Bhabhi" (the loser).

### Key Rules:
- **Starting**: The player with the **Ace of Spades** starts the game.
- **Following Suit**: Players must follow the suit of the lead card if they have it.
- **Thoka (Penalty)**: If a player does not have the lead suit and plays a different suit, the player who played the highest card of the lead suit must take all the cards in the pile.
- **Winning**: You win by getting rid of all your cards. The game continues until only one person is left.

---

## 🚀 Setup Instructions

### 1. Prerequisites
- [Node.js](https://nodejs.org/) installed.
- [Expo Go](https://expo.dev/go) app on your mobile device (for testing on real hardware).

### 2. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   node server.js
   ```
   *Note: The server will automatically detect your local IP address and log it to the console.*

### 3. Frontend Setup
1. Install root dependencies:
   ```bash
   npm install
   ```
2. Update the Server IP:
   Open `app/components/Table.jsx` and update the `SERVER_URL` constant with the IP address shown in your backend terminal:
   ```javascript
   const SERVER_URL = "http://YOUR_LOCAL_IP:3000";
   ```
3. Start the Expo app:
   ```bash
   npx expo start
   ```
4. Scan the QR code with your phone or press `w` to open in the web browser.

---

## 🛠 Tech Stack
- **Frontend**: React Native, Expo, Lucide Icons, React Navigation.
- **Backend**: Node.js, Express, Socket.io.
- **Real-time**: WebSockets for game state synchronization.

## 📝 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
