import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Card, Form, Input, Button, Select, message, Typography } from 'antd';
import { UserOutlined, LockOutlined, TeamOutlined } from '@ant-design/icons';

const { Title } = Typography;

function Register() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const res = await axios.post('http://localhost:3000/api/register', values);
      message.success(`Success! User ${res.data.username} created`);
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      message.error(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card style={{ maxWidth: 500, margin: '0 auto', boxShadow: '0 10px 40px rgba(0,0,0,0.1)' }}>
      <Title level={2} style={{ textAlign: 'center', marginBottom: 30 }}>Register</Title>
      <Form onFinish={onFinish} layout="vertical">
        <Form.Item name="username" rules={[{ required: true, message: 'Please enter username' }]}>
          <Input prefix={<UserOutlined />} placeholder="Username" size="large" />
        </Form.Item>
        <Form.Item name="password" rules={[{ required: true, message: 'Please enter password' }]}>
          <Input.Password prefix={<LockOutlined />} placeholder="Password" size="large" />
        </Form.Item>
        <Form.Item name="role" rules={[{ required: true }]} initialValue="participant">
          <Select size="large">
            <Select.Option value="participant">Participant</Select.Option>
            <Select.Option value="organizer">Organizer</Select.Option>
          </Select>
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} size="large" block>
            Register
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
}

export default Register;