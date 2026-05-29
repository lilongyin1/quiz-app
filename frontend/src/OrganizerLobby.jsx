import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';

function OrganizerLobby() {
  const location = useLocation();
  const navigate = useNavigate();
  const { roomCode, quizId, username } = location.state || {};
  const [participants, setParticipants] = useState([]);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!roomCode) {
      navigate('/create-quiz');
      return;
    }

    const userId = localStorage.getItem('userId');
    if (!userId) {
      navigate('/login');
      return;
    }

    const newSocket = io('http://localhost:3000');
    setSocket(newSocket);

    newSocket.emit('join_room', { roomCode, userId, username: username || localStorage.getItem('username') });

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
          username: username || localStorage.getItem('username'),
          totalQuestions: data.totalQuestions
        }
      });
    });

    newSocket.on('error', (data) => {
      console.error('Socket error:', data);
      alert(data.message);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [roomCode, quizId, username, navigate]);

  const startQuiz = () => {
    if (socket) {
      console.log('Emitting start_quiz for room:', roomCode);
      socket.emit('start_quiz', { roomCode });
    } else {
      alert('Not connected to server');
    }
  };

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomCode);
    alert('Room code copied!');
  };

  return (
    <div style={{ maxWidth: '600px', margin: '50px auto', textAlign: 'center' }}>
      <h2>Organizer Lobby</h2>
      <div style={{ 
        backgroundColor: '#e8f4f8', 
        padding: '15px', 
        borderRadius: '10px',
        margin: '20px 0'
      }}>
        <p style={{ fontSize: '18px' }}>Share this room code with participants:</p>
        <h1 style={{ 
          fontSize: '48px', 
          letterSpacing: '5px',
          backgroundColor: 'white',
          padding: '10px',
          borderRadius: '8px',
          fontFamily: 'monospace'
        }}>
          {roomCode}
        </h1>
        <button onClick={copyRoomCode} style={{ marginTop: '10px', padding: '5px 15px' }}>
          📋 Copy Code
        </button>
      </div>

      <h3>Participants ({participants.length})</h3>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {participants.map((p, i) => (
          <li key={i} style={{ padding: '8px', borderBottom: '1px solid #eee' }}>{p}</li>
        ))}
      </ul>

      <button 
        onClick={startQuiz}
        style={{
          padding: '15px 40px',
          fontSize: '20px',
          backgroundColor: '#4CAF50',
          color: 'white',
          border: 'none',
          borderRadius: '8px',
          marginTop: '30px',
          cursor: 'pointer'
        }}
      >
        🚀 Start Quiz
      </button>
    </div>
  );
}

export default OrganizerLobby;