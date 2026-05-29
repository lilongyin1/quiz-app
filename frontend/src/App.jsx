import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { Layout, Menu, Typography } from 'antd';
import { HomeOutlined, UserAddOutlined, LoginOutlined } from '@ant-design/icons';
import Register from './Register';
import Login from './Login';
import CreateQuiz from './CreateQuiz';
import JoinRoom from './JoinRoom';
import QuizLobby from './QuizLobby';
import QuizPlay from './QuizPlay';
import OrganizerLobby from './OrganizerLobby';

const { Header, Content, Footer } = Layout;
const { Title } = Typography;

function App() {
  return (
    <BrowserRouter>
      <Layout style={{ minHeight: '100vh' }}>
        <Header style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: '0 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Title level={3} style={{ color: 'white', margin: '16px 0' }}>
              🎯 Quiz App
            </Title>
            <Menu theme="dark" mode="horizontal" style={{ background: 'transparent', borderBottom: 'none' }}>
              <Menu.Item key="register" icon={<UserAddOutlined />}>
                <Link to="/register">Register</Link>
              </Menu.Item>
              <Menu.Item key="login" icon={<LoginOutlined />}>
                <Link to="/login">Login</Link>
              </Menu.Item>
            </Menu>
          </div>
        </Header>
        
        <Content style={{ padding: '24px', minHeight: '80vh' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <Routes>
              <Route path="/register" element={<Register />} />
              <Route path="/login" element={<Login />} />
              <Route path="/create-quiz" element={<CreateQuiz />} />
              <Route path="/join-room" element={<JoinRoom />} />
              <Route path="/quiz-lobby" element={<QuizLobby />} />
              <Route path="/quiz-play" element={<QuizPlay />} />
              <Route path="/organizer-lobby" element={<OrganizerLobby />} />
            </Routes>
          </div>
        </Content>
        
        <Footer style={{ textAlign: 'center', background: '#f0f2f5' }}>
          Quiz App ©2025 Created with VK Education
        </Footer>
      </Layout>
    </BrowserRouter>
  );
}

export default App;