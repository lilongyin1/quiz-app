import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';

function QuizPlay() {
  const location = useLocation();
  const navigate = useNavigate();
  const { roomCode, userId, username, totalQuestions } = location.state || {};
  
  const [socket, setSocket] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [selectedAnswers, setSelectedAnswers] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [answerResult, setAnswerResult] = useState(null);
  const [scores, setScores] = useState([]);
  const [finished, setFinished] = useState(false);
  const [finalLeaderboard, setFinalLeaderboard] = useState(null);
  const [questionNumber, setQuestionNumber] = useState(0);
  const [totalQ, setTotalQ] = useState(totalQuestions || 0);

  useEffect(() => {
    console.log('QuizPlay mounted with:', { roomCode, userId, username, totalQuestions });
    
    if (!roomCode || !userId) {
      console.log('Missing params, redirecting to join-room');
      navigate('/join-room');
      return;
    }

    const newSocket = io('http://localhost:3000');
    setSocket(newSocket);

    newSocket.emit('join_room', { roomCode, userId, username });

    newSocket.on('quiz_started', (data) => {
      console.log('Quiz started event received');
      setTotalQ(data.totalQuestions);
    });

    newSocket.on('new_question', (data) => {
      console.log('New question:', data);
      setCurrentQuestion(data);
      setSelectedAnswers([]);
      setAnswerResult(null);
      setTimeLeft(data.timeLimit);
      setQuestionNumber(data.number);
      setScores([]);
    });

    newSocket.on('answer_result', (data) => {
      console.log('Answer result:', data);
      setAnswerResult(data);
    });

    newSocket.on('question_results', (data) => {
      console.log('Question results:', data);
      setScores(data.scores);
      setTimeout(() => setScores([]), 2500);
    });

    newSocket.on('quiz_ended', (data) => {
      console.log('Quiz ended:', data);
      setFinalLeaderboard(data.leaderboard);
      setFinished(true);
      newSocket.disconnect();
    });

    newSocket.on('error', (data) => {
      console.error('Socket error:', data);
      alert(data.message);
      navigate('/join-room');
    });

    return () => {
      newSocket.disconnect();
    };
  }, [roomCode, userId, username, totalQuestions, navigate]);

  useEffect(() => {
    if (timeLeft > 0 && !answerResult) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [timeLeft, answerResult]);

  const handleAnswer = (answer) => {
    if (answerResult || !socket) return;
    
    let newAnswers;
    if (currentQuestion.type === 'single') {
      newAnswers = [answer];
      setSelectedAnswers([answer]);
    } else {
      if (selectedAnswers.includes(answer)) {
        newAnswers = selectedAnswers.filter(a => a !== answer);
      } else {
        newAnswers = [...selectedAnswers, answer];
      }
      setSelectedAnswers(newAnswers);
    }
    
    socket.emit('submit_answer', { roomCode, userId, answer: newAnswers });
  };

  if (finished && finalLeaderboard) {
    return (
      <div style={{ maxWidth: '600px', margin: '50px auto', textAlign: 'center' }}>
        <h2>🏆 Final Leaderboard 🏆</h2>
        <div style={{ margin: '30px 0', textAlign: 'left' }}>
          {finalLeaderboard.map((p, idx) => (
            <div key={idx} style={{ 
              padding: '12px', 
              margin: '8px 0',
              borderRadius: '8px',
              borderBottom: '1px solid #ddd',
              backgroundColor: idx === 0 ? '#ffd700' : idx === 1 ? '#c0c0c0' : idx === 2 ? '#cd7f32' : '#f9f9f9',
              fontWeight: idx < 3 ? 'bold' : 'normal',
              fontSize: idx === 0 ? '18px' : '16px'
            }}>
              {idx + 1}. {p.username} - {p.score} points
              {idx === 0 && ' 👑'}
              {idx === 1 && ' 🥈'}
              {idx === 2 && ' 🥉'}
            </div>
          ))}
        </div>
        <button 
          onClick={() => navigate('/join-room')} 
          style={{ 
            padding: '12px 24px', 
            fontSize: '16px',
            backgroundColor: '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer'
          }}
        >
          Join Another Quiz
        </button>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div style={{ maxWidth: '600px', margin: '50px auto', textAlign: 'center' }}>
        <h2>Get ready!</h2>
        <p>The quiz will start soon...</p>
        {totalQ > 0 && <p>Total questions: {totalQ}</p>}
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '800px', margin: '20px auto', padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
        <span>Question {questionNumber} / {totalQ}</span>
        <span>Time left: <strong style={{ color: timeLeft < 10 ? 'red' : 'black' }}>{timeLeft}s</strong></span>
      </div>
      
      <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '10px', minHeight: '200px' }}>
        <h3>{currentQuestion.text}</h3>
        {currentQuestion.imageUrl && <img src={currentQuestion.imageUrl} alt="question" style={{ maxWidth: '100%' }} />}
        
        <div style={{ marginTop: '20px' }}>
          {currentQuestion.options.map((opt, idx) => (
            <button
              key={idx}
              onClick={() => handleAnswer(idx.toString())}
              style={{
                display: 'block',
                width: '100%',
                padding: '12px',
                margin: '8px 0',
                textAlign: 'left',
                backgroundColor: selectedAnswers.includes(idx.toString()) ? '#4CAF50' : '#f0f0f0',
                color: selectedAnswers.includes(idx.toString()) ? 'white' : 'black',
                border: 'none',
                borderRadius: '5px',
                cursor: answerResult ? 'default' : 'pointer'
              }}
              disabled={!!answerResult}
            >
              {String.fromCharCode(65 + idx)}. {opt}
            </button>
          ))}
        </div>
        
        {answerResult && (
          <div style={{ 
            marginTop: '20px', 
            padding: '10px', 
            backgroundColor: answerResult.isCorrect ? '#d4edda' : '#f8d7da', 
            borderRadius: '5px',
            textAlign: 'center'
          }}>
            {answerResult.isCorrect ? '✓ Correct! +10 points' : '✗ Wrong! No points'}
          </div>
        )}
      </div>
      
      {scores.length > 0 && (
        <div style={{ marginTop: '20px', border: '1px solid #ccc', padding: '15px', borderRadius: '10px' }}>
          <h3>Current Scores</h3>
          {scores.slice(0, 5).map((s, i) => (
            <div key={i} style={{ padding: '5px 0' }}>{i+1}. {s.username} - {s.score} pts</div>
          ))}
        </div>
      )}
    </div>
  );
}

export default QuizPlay;