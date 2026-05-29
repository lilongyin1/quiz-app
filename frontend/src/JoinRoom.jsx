import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';

function JoinRoom() {
  const [roomCode, setRoomCode] = useState('');
  const [message, setMessage] = useState('');
  const navigate = useNavigate();
  
  const userId = localStorage.getItem('userId');
  const username = localStorage.getItem('username');

  if (!userId) {
    navigate('/login');
    return null;
  }

  const handleJoin = () => {
    if (!roomCode) {
      setMessage('Please enter room code');
      return;
    }

    const socket = io('http://localhost:3000');
    socket.emit('join_room', { roomCode, userId, username });
    
    socket.on('joined', (data) => {
      socket.disconnect();
      navigate('/quiz-lobby', { state: { roomCode, userId, username } });
    });
    
    socket.on('error', (data) => {
      setMessage(data.message);
      socket.disconnect();
    });
  };

  return (
    <div style={{ maxWidth: '400px', margin: '100px auto', textAlign: 'center' }}>
      <h2>Join Quiz</h2>
      <p>User: {username}</p>
      <input
        type="text"
        placeholder="Enter room code"
        value={roomCode}
        onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
        style={{ width: '100%', padding: '10px', fontSize: '18px', textAlign: 'center' }}
      />
      <button onClick={handleJoin} style={{ padding: '10px 30px', marginTop: '20px', fontSize: '16px' }}>
        Join
      </button>
      {message && <p style={{ color: 'red', marginTop: '20px' }}>{message}</p>}
    </div>
  );
}

export default JoinRoom;