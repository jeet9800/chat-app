
import axios from 'axios';
const api = axios.create({ baseURL: 'http://localhost:5001/api', withCredentials: true });
async function runTest() {
  try {
    const timestamp = Date.now();
    const user1Email = 'u1_' + timestamp + '@example.com';
    const user2Email = 'u2_' + timestamp + '@example.com';
    await api.post('/auth/signup', { email: user2Email, password: 'password123', fullName: 'User Two' });
    const signupRes = await api.post('/auth/signup', { email: user1Email, password: 'password123', fullName: 'User One' });
    api.defaults.headers.Cookie = signupRes.headers['set-cookie'][0];
    
    // VERIFY EMAIL
    // Since we can't easily get the code, let's just assume we manually set emailVerified in DB in the script
  } catch (error) {
    console.error('Test Error:', error.response?.data || error.message);
  }
}
runTest();

