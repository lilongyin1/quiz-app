const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('./database');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: { origin: "http://localhost:5173", credentials: true }
});

app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(cookieParser());
app.use(express.json());

app.get('/api/health', (req, res) => {
  try {
    db.prepare('SELECT 1 as test').get();
    res.json({ status: 'ok', message: 'Backend running with SQLite' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.post('/api/register', (req, res) => {
  const { username, password, role } = req.body;
  
  if (!username || !password || !role) {
    return res.status(400).json({ error: 'Missing fields' });
  }
  
  try {
    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existing) {
      return res.status(400).json({ error: 'Username already exists' });
    }
    
    const hashedPassword = bcrypt.hashSync(password, 10);
    const id = Date.now().toString();
    
    db.prepare('INSERT INTO users (id, username, password, role) VALUES (?, ?, ?, ?)')
      .run(id, username, hashedPassword, role);
    
    res.json({ id, username, role });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: 'Missing fields' });
  }
  
  try {
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user) {
      return res.status(400).json({ error: 'User not found' });
    }
    
    const valid = bcrypt.compareSync(password, user.password);
    if (!valid) {
      return res.status(400).json({ error: 'Invalid password' });
    }
    
    res.json({ id: user.id, username: user.username, role: user.role });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/quizzes', (req, res) => {
  const { title, questions, organizerId } = req.body;
  
  if (!title || !questions || !organizerId) {
    return res.status(400).json({ error: 'Missing fields' });
  }
  
  try {
    const roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const quizId = uuidv4();
    
    db.prepare('INSERT INTO quizzes (id, title, room_code, organizer_id) VALUES (?, ?, ?, ?)')
      .run(quizId, title, roomCode, organizerId);
    
    const stmt = db.prepare(`
      INSERT INTO questions (id, text, image_url, type, time_limit, options, correct, quiz_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    for (const q of questions) {
      const questionId = uuidv4();
      stmt.run(
        questionId,
        q.text,
        null,
        q.type,
        q.timeLimit,
        JSON.stringify(q.options),
        JSON.stringify(q.correct),
        quizId
      );
    }
    
    res.json({ quizId, roomCode });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


const rooms = new Map(); // quizId -> { participants, currentQuestion, scores }

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join_room', ({ roomCode, userId, username }) => {
    try {
      const quiz = db.prepare(`
        SELECT q.*, u.username as organizer_name 
        FROM quizzes q
        JOIN users u ON q.organizer_id = u.id
        WHERE q.room_code = ? AND q.is_active = 0
      `).get(roomCode);

      if (!quiz) {
        socket.emit('error', { message: 'Invalid room code' });
        return;
      }

      socket.join(roomCode);
      socket.roomCode = roomCode;
      socket.userId = userId;
      socket.username = username;

      if (!rooms.has(roomCode)) {
        rooms.set(roomCode, {
          quizId: quiz.id,
          organizerId: quiz.organizer_id,
          participants: [],
          scores: new Map(),
          currentQuestion: -1,
          questions: [],
          started: false
        });
      }

      const room = rooms.get(roomCode);
      if (!room.participants.find(p => p.userId === userId)) {
        room.participants.push({ userId, username, socketId: socket.id });
        room.scores.set(userId, 0);
      }

      socket.emit('joined', { quizId: quiz.id, title: quiz.title });
      
      // 广播更新给房间内所有人（包括组织者）
      io.to(roomCode).emit('participants_update', { 
        count: room.participants.length,
        participants: room.participants.map(p => p.username)
      });
      
      console.log(`User ${username} joined room ${roomCode}, total: ${room.participants.length}`);
    } catch (err) {
      console.error('Join room error:', err);
      socket.emit('error', { message: err.message });
    }
  });

  socket.on('start_quiz', ({ roomCode }) => {
    console.log(`Start quiz requested for room ${roomCode}`);
    const room = rooms.get(roomCode);
    if (!room) {
      console.log(`Room ${roomCode} not found`);
      return;
    }
    
    const questions = db.prepare('SELECT * FROM questions WHERE quiz_id = ? ORDER BY id')
      .all(room.quizId);
    
    room.questions = questions;
    room.started = true;
    room.currentQuestion = -1;
    
    io.to(roomCode).emit('quiz_started', { totalQuestions: questions.length });
    console.log(`Quiz started in room ${roomCode}, ${questions.length} questions`);
    
    setTimeout(() => {
      nextQuestion(roomCode);
    }, 2000);
  });

  async function nextQuestion(roomCode) {
    const room = rooms.get(roomCode);
    if (!room || !room.started) return;
    
    room.currentQuestion++;
    
    if (room.currentQuestion >= room.questions.length) {
      endQuiz(roomCode);
      return;
    }
    
    const question = room.questions[room.currentQuestion];
    const timeLimit = question.time_limit;
    
    room.currentAnswers = new Map();
    room.questionStartTime = Date.now();
    
    io.to(roomCode).emit('new_question', {
      number: room.currentQuestion + 1,
      total: room.questions.length,
      text: question.text,
      imageUrl: question.image_url,
      options: JSON.parse(question.options),
      type: question.type,
      timeLimit: timeLimit
    });
    
    if (room.timeout) clearTimeout(room.timeout);
    room.timeout = setTimeout(() => {
      submitResults(roomCode);
    }, timeLimit * 1000);
  }

  socket.on('submit_answer', ({ roomCode, userId, answer }) => {
  const room = rooms.get(roomCode);
  if (!room || !room.started) return;
  
  if (room.currentAnswers.has(userId)) {
    // 已经答过这道题了
    return;
  }
  
  const question = room.questions[room.currentQuestion];
  let correctAnswers = [];
  
  try {
    correctAnswers = JSON.parse(question.correct);
    // 确保 correctAnswers 是数组
    if (!Array.isArray(correctAnswers)) {
      correctAnswers = [correctAnswers];
    }
  } catch (e) {
    console.error('Parse correct error:', e);
    correctAnswers = [];
  }
  
  // 确保 answer 是数组
  const userAnswer = Array.isArray(answer) ? answer : [answer];
  
  let isCorrect = false;
  if (question.type === 'single') {
    // 单选题：答案完全匹配
    isCorrect = userAnswer.length === 1 && correctAnswers.length === 1 && userAnswer[0] === correctAnswers[0];
  } else {
    // 多选题：长度相同且所有元素都在 correctAnswers 中
    isCorrect = userAnswer.length === correctAnswers.length && 
                userAnswer.every(a => correctAnswers.includes(a));
  }
  
  const points = isCorrect ? 10 : 0;
  
  room.currentAnswers.set(userId, { isCorrect, points, answer: userAnswer });
  room.scores.set(userId, (room.scores.get(userId) || 0) + points);
  
  console.log(`Answer for room ${roomCode}: user ${userId}, correct=${isCorrect}, points=${points}`);
  
  socket.emit('answer_result', { isCorrect, points });
});
  function submitResults(roomCode) {
    const room = rooms.get(roomCode);
    if (!room) return;
    
    const results = Array.from(room.scores.entries()).map(([userId, totalScore]) => {
      const participant = room.participants.find(p => p.userId === userId);
      return { username: participant?.username || userId, score: totalScore };
    });
    
    io.to(roomCode).emit('question_results', {
      questionNumber: room.currentQuestion + 1,
      scores: results.sort((a,b) => b.score - a.score)
    });
    
    if (room.timeout) clearTimeout(room.timeout);
    
    setTimeout(() => {
      nextQuestion(roomCode);
    }, 3000);
  }

  function endQuiz(roomCode) {
    const room = rooms.get(roomCode);
    if (!room) return;
    
    const finalScores = Array.from(room.scores.entries()).map(([userId, score]) => {
      const participant = room.participants.find(p => p.userId === userId);
      return { username: participant?.username || userId, score };
    }).sort((a,b) => b.score - a.score);
    
    io.to(roomCode).emit('quiz_ended', { leaderboard: finalScores });
    
    const stmt = db.prepare('INSERT INTO participants (id, user_id, quiz_id, score) VALUES (?, ?, ?, ?)');
    for (const [userId, score] of room.scores) {
      const participant = room.participants.find(p => p.userId === userId);
      if (participant) {
        stmt.run(uuidv4(), userId, room.quizId, score);
      }
    }
    
    setTimeout(() => rooms.delete(roomCode), 60000);
  }

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    if (socket.roomCode) {
      const room = rooms.get(socket.roomCode);
      if (room) {
        room.participants = room.participants.filter(p => p.socketId !== socket.id);
        io.to(socket.roomCode).emit('participants_update', { 
          count: room.participants.length,
          participants: room.participants.map(p => p.username)
        });
      }
    }
  });
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Backend running at http://localhost:3000`);
});