import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';

function QuizLobby() {
  const location = useLocation();
  const navigate = useNavigate();
  const { roomCode, userId, username } = location.state || {};
  const [participants, setParticipants] = useState([]);
  const [message, setMessage] = useState('');
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!roomCode || !userId) {
      navigate('/join-room');
      return;
    }

    const newSocket = io('http://localhost:3000');
    setSocket(newSocket);

    newSocket.emit('join_room', { roomCode, userId, username });

    newSocket.on('joined', () => {
      setMessage('Waiting for organizer to start...');
    });

    newSocket.on('participants_update', (data) => {
      console.log('Participants update:', data);
      setParticipants(data.participants || []);
    });

    newSocket.on('quiz_started', (data) => {
      console.log('Quiz started, navigating to play...');
      newSocket.disconnect();
      navigate('/quiz-play', {
        state: {
          roomCode,
          userId,
          username,
          totalQuestions: data.totalQuestions
        }
      });
    });

    newSocket.on('error', (data) => {
      console.error('Socket error:', data);
      setMessage(data.message);
      setTimeout(() => navigate('/join-room'), 2000);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [roomCode, userId, username, navigate]);

  return (
    <div style={{ maxWidth: '600px', margin: '50px auto', textAlign: 'center' }}>
      <h2>Quiz Lobby</h2>
      <p>Room Code: <strong>{roomCode}</strong></p>
      <p>Your name: {username}</p>
      
      <h3>Participants ({participants.length})</h3>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {participants.map((p, i) => (
          <li key={i} style={{ padding: '8px', borderBottom: '1px solid #eee' }}>{p}</li>
        ))}
      </ul>
      
      <p style={{ marginTop: '20px', color: '#666' }}>{message || 'Connecting...'}</p>
    </div>
  );
}

export default QuizLobby;