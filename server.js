const express = require('express');
const app = express();
const server = require('http').createServer(app);
const io = require('socket.io')(server);
const path = require('path');

app.use(express.static('public'));

let wordToGuess = 'SOCKET';
let chatHistory = [];
let connectedUsers = {};

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

io.on('connection', (socket) => {
  console.log('New user connected:', socket.id);

  socket.on('new_user', (username) => {
    connectedUsers[socket.id] = username;
    
    socket.emit('chat_history', {
      messages: chatHistory,
      wordLength: wordToGuess.length
    });
    
    const joinMessage = {
      type: 'system',
      message: `${username} has joined the chat!`,
      timestamp: new Date().toLocaleTimeString()
    };
    
    chatHistory.push(joinMessage);
    io.emit('user_joined', joinMessage);
    
    console.log(`${username} joined the game`);
  });

  socket.on('send_message', (data) => {
    const username = connectedUsers[socket.id];
    const message = data.message.trim();
    
    if (!message) return;
    
    if (message.toUpperCase() === wordToGuess) {
      const winMessage = {
        type: 'win',
        username: username,
        message: message,
        timestamp: new Date().toLocaleTimeString()
      };
      
      chatHistory.push(winMessage);
      io.emit('correct_guess', {
        message: winMessage,
        word: wordToGuess,
        winner: username
      });
      
      setTimeout(() => {
        resetGame();
      }, 3000);
      
    } else {
      const chatMessage = {
        type: 'chat',
        username: username,
        message: message,
        timestamp: new Date().toLocaleTimeString()
      };
      
      chatHistory.push(chatMessage);
      io.emit('new_message', chatMessage);
    }
  });

  socket.on('disconnect', () => {
    const username = connectedUsers[socket.id];
    
    if (username) {
      const leaveMessage = {
        type: 'system',
        message: `${username} has left the chat`,
        timestamp: new Date().toLocaleTimeString()
      };
      
      chatHistory.push(leaveMessage);
      io.emit('user_left', leaveMessage);
      
      delete connectedUsers[socket.id];
      console.log(`${username} disconnected`);
    }
  });
});

function resetGame() {
  const words = ['SOCKET', 'NODEJS', 'JAVASCRIPT', 'REALTIME', 'CHAT', 'SERVER', 'CLIENT', 'BROWSER'];
  wordToGuess = words[Math.floor(Math.random() * words.length)];
  
  const resetMessage = {
    type: 'system',
    message: `New round! Guess the ${wordToGuess.length}-letter word!`,
    timestamp: new Date().toLocaleTimeString()
  };
  
  chatHistory.push(resetMessage);
  
  io.emit('game_reset', {
    message: resetMessage,
    wordLength: wordToGuess.length
  });
  
  console.log(`Game reset. New word: ${wordToGuess}`);
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Word to guess: ${wordToGuess}`);
});