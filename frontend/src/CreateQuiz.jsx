import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

function CreateQuiz() {
  const [title, setTitle] = useState('');
  const [questions, setQuestions] = useState([
    { text: '', type: 'single', timeLimit: 30, options: ['', '', '', ''], correct: [] }
  ]);
  const [message, setMessage] = useState('');
  const [createdRoomCode, setCreatedRoomCode] = useState(null);
  const navigate = useNavigate();

  const userId = localStorage.getItem('userId');
  const username = localStorage.getItem('username');

  if (!userId) {
    navigate('/login');
    return null;
  }

  const addQuestion = () => {
    setQuestions([...questions, { text: '', type: 'single', timeLimit: 30, options: ['', '', '', ''], correct: [] }]);
  };

  const removeQuestion = (index) => {
    const newQuestions = [...questions];
    newQuestions.splice(index, 1);
    setQuestions(newQuestions);
  };

  const updateQuestion = (index, field, value) => {
    const newQuestions = [...questions];
    newQuestions[index][field] = value;
    setQuestions(newQuestions);
  };

  const updateOption = (qIndex, optIndex, value) => {
    const newQuestions = [...questions];
    newQuestions[qIndex].options[optIndex] = value;
    setQuestions(newQuestions);
  };

  const toggleCorrect = (qIndex, optIndex) => {
    const newQuestions = [...questions];
    const q = newQuestions[qIndex];
    if (q.type === 'single') {
      q.correct = [optIndex.toString()];
    } else {
      const idx = optIndex.toString();
      if (q.correct.includes(idx)) {
        q.correct = q.correct.filter(c => c !== idx);
      } else {
        q.correct.push(idx);
      }
    }
    setQuestions(newQuestions);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title) {
      setMessage('Please enter quiz title');
      return;
    }
    if (questions.some(q => !q.text || q.options.some(opt => !opt))) {
      setMessage('Please fill all question texts and options');
      return;
    }

    try {
      const res = await axios.post('http://localhost:3000/api/quizzes', {
        title,
        questions,
        organizerId: userId
      });
      
      setCreatedRoomCode(res.data.roomCode);
      setMessage(`Quiz created successfully!`);
      
      setTimeout(() => {
        navigate('/organizer-lobby', { 
          state: { 
            roomCode: res.data.roomCode, 
            quizId: res.data.quizId, 
            username 
          } 
        });
      }, 2000);
    } catch (err) {
      setMessage(err.response?.data?.error || 'Failed to create quiz');
    }
  };

  const copyRoomCode = () => {
    if (createdRoomCode) {
      navigator.clipboard.writeText(createdRoomCode);
      alert('Room code copied!');
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>
      <h2>Create Quiz</h2>
      <p>Organizer: {username}</p>
      
      {createdRoomCode && (
        <div style={{ 
          backgroundColor: '#e8f4f8', 
          padding: '15px', 
          borderRadius: '10px', 
          margin: '20px 0',
          textAlign: 'center'
        }}>
          <p style={{ fontSize: '18px', margin: 0 }}>✅ Quiz Created!</p>
          <h1 style={{ 
            fontSize: '42px', 
            letterSpacing: '5px',
            backgroundColor: 'white',
            padding: '10px',
            borderRadius: '8px',
            fontFamily: 'monospace',
            margin: '10px 0'
          }}>
            {createdRoomCode}
          </h1>
          <button onClick={copyRoomCode} style={{ padding: '5px 15px' }}>
            📋 Copy Code
          </button>
          <p style={{ fontSize: '12px', color: '#666', marginTop: '10px' }}>
            Redirecting to lobby...
          </p>
        </div>
      )}
      
      <form onSubmit={handleSubmit}>
        <div>
          <input
            type="text"
            placeholder="Quiz Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ width: '100%', padding: '8px', margin: '10px 0', fontSize: '16px' }}
            required
          />
        </div>

        {questions.map((q, qIdx) => (
          <div key={qIdx} style={{ border: '1px solid #ccc', padding: '15px', margin: '15px 0', borderRadius: '5px' }}>
            <h4>Question {qIdx + 1}</h4>
            <div>
              <input
                type="text"
                placeholder="Question text"
                value={q.text}
                onChange={(e) => updateQuestion(qIdx, 'text', e.target.value)}
                style={{ width: '100%', padding: '8px', margin: '5px 0' }}
                required
              />
            </div>
            <div>
              <select
                value={q.type}
                onChange={(e) => updateQuestion(qIdx, 'type', e.target.value)}
                style={{ width: '100%', padding: '8px', margin: '5px 0' }}
              >
                <option value="single">Single Choice</option>
                <option value="multiple">Multiple Choice</option>
              </select>
            </div>
            <div>
              <label>Time limit (seconds): </label>
              <input
                type="number"
                value={q.timeLimit}
                onChange={(e) => updateQuestion(qIdx, 'timeLimit', parseInt(e.target.value))}
                style={{ width: '100px', padding: '8px', margin: '5px 0' }}
                min="5"
                max="120"
              />
            </div>
            <div>
              <label>Options:</label>
              {q.options.map((opt, optIdx) => (
                <div key={optIdx} style={{ margin: '5px 0' }}>
                  <input
                    type="text"
                    placeholder={`Option ${optIdx + 1}`}
                    value={opt}
                    onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                    style={{ width: '70%', padding: '8px', marginRight: '10px' }}
                    required
                  />
                  <label>
                    <input
                      type={q.type === 'single' ? 'radio' : 'checkbox'}
                      name={`q${qIdx}`}
                      checked={q.correct.includes(optIdx.toString())}
                      onChange={() => toggleCorrect(qIdx, optIdx)}
                      style={{ marginLeft: '10px' }}
                    />
                    Correct
                  </label>
                </div>
              ))}
            </div>
            {questions.length > 1 && (
              <button type="button" onClick={() => removeQuestion(qIdx)} style={{ marginTop: '10px', backgroundColor: '#f44336', color: 'white' }}>
                Remove Question
              </button>
            )}
          </div>
        ))}

        <button type="button" onClick={addQuestion} style={{ padding: '10px 20px', margin: '10px 0' }}>
          + Add Question
        </button>
        <br />
        <button type="submit" style={{ padding: '10px 20px', backgroundColor: '#4CAF50', color: 'white', marginTop: '10px' }}>
          Save & Publish
        </button>
      </form>
      {message && !createdRoomCode && <p style={{ marginTop: '10px', color: message.includes('success') ? 'green' : 'red' }}>{message}</p>}
    </div>
  );
}

export default CreateQuiz;