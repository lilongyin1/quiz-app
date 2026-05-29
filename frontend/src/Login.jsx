import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Card, Form, Input, Button, message, Typography } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';

const { Title } = Typography;

function Login() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const res = await axios.post('http://localhost:3000/api/login', values);
      localStorage.setItem('userId', res.data.id);
      localStorage.setItem('username', res.data.username);
      localStorage.setItem('role', res.data.role);
      message.success(`Welcome ${res.data.username}!`);
      setTimeout(() => {
        if (res.data.role === 'organizer') {
          navigate('/create-quiz');
        } else {
          navigate('/join-room');
        }
      }, 1000);
    } catch (err) {
      message.error(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card style={{ maxWidth: 500, margin: '0 auto', boxShadow: '0 10px 40px rgba(0,0,0,0.1)' }}>
      <Title level={2} style={{ textAlign: 'center', marginBottom: 30 }}>Login</Title>
      <Form onFinish={onFinish} layout="vertical">
        <Form.Item name="username" rules={[{ required: true, message: 'Please enter username' }]}>
          <Input prefix={<UserOutlined />} placeholder="Username" size="large" />
        </Form.Item>
        <Form.Item name="password" rules={[{ required: true, message: 'Please enter password' }]}>
          <Input.Password prefix={<LockOutlined />} placeholder="Password" size="large" />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} size="large" block>
            Login
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
}

export default Login;