import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5001/api',
  withCredentials: true
});

let cookie = '';

async function runTest() {
  try {
    console.log('Logging in test1...');
    const loginRes = await api.post('/auth/login', { email: 'test1@example.com', password: 'password123' });
    cookie = loginRes.headers['set-cookie'][0];
    
    // Add auth to future requests
    api.defaults.headers.Cookie = cookie;

    console.log('Logged in successfully, searching for test2...');
    const searchRes = await api.post('/contacts/search', { email: 'test2@example.com' });
    console.log('Search result:', searchRes.data);
    
    const contactId = searchRes.data._id;
    console.log('Adding contact...');
    const addRes = await api.post('/contacts/add', { contactId });
    console.log('Add contact result:', addRes.data);

    console.log('Starting direct conversation...');
    const startRes = await api.post(`/messages/start-direct/${contactId}`);
    console.log('Start direct conversation result:', startRes.data);

    console.log('Getting conversations...');
    const convRes = await api.get('/messages/conversations');
    console.log('Conversations:', JSON.stringify(convRes.data, null, 2));

  } catch (error) {
    console.error('Test Error:', error.response?.data || error.message);
  }
}

runTest();
