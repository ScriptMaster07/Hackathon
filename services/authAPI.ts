const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const USE_BACKEND = false; // Set to true when backend is ready

export const authAPI = {
  register: async (username: string, password: string, currency: string = 'INR') => {
    // Try API first if enabled
    if (USE_BACKEND) {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ username, password, currency })
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Registration failed');
        }

        return data;
      } catch (error: any) {
        console.log('API unavailable, using demo mode');
      }
    }

    // Fallback to localStorage (demo mode)
    try {
      const storedUsers = JSON.parse(localStorage.getItem('orbit_registered_users') || '[]');

      if (storedUsers.some((u: any) => u.username === username.toLowerCase())) {
        throw new Error('Username already exists');
      }

      const newUser = {
        id: Date.now().toString(),
        username: username.toLowerCase(),
        password, // In production, passwords should be hashed
        currency
      };

      localStorage.setItem('orbit_registered_users', JSON.stringify([...storedUsers, newUser]));

      return {
        success: true,
        user: {
          id: newUser.id,
          username: newUser.username,
          role: 'USER',
          currency: newUser.currency
        }
      };
    } catch (error: any) {
      throw new Error(error.message || 'Registration failed');
    }
  },

  login: async (username: string, password: string) => {
    // Try API first if enabled
    if (USE_BACKEND) {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ username, password })
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Login failed');
        }

        return data;
      } catch (error: any) {
        console.log('API unavailable, using demo mode');
      }
    }

    // Fallback to localStorage (demo mode)
    try {
      const storedUsers = JSON.parse(localStorage.getItem('orbit_registered_users') || '[]');
      const found = storedUsers.find((u: any) => u.username === username.toLowerCase() && u.password === password);

      if (!found) {
        throw new Error('Invalid credentials');
      }

      return {
        success: true,
        user: {
          id: found.id,
          username: found.username,
          role: 'USER',
          currency: found.currency
        }
      };
    } catch (error: any) {
      throw new Error(error.message || 'Login failed');
    }
  },

  adminLogin: async (username: string, password: string) => {
    // Try API first if enabled
    if (USE_BACKEND) {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/admin-login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ username, password })
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Admin login failed');
        }

        return data;
      } catch (error: any) {
        console.log('API unavailable, using demo mode');
      }
    }

    // Hardcoded admin fallback
    if (username === 'admin' && password === 'admin') {
      return {
        success: true,
        user: {
          id: 'admin-1',
          username: 'Administrator',
          role: 'ADMIN',
          currency: 'INR'
        }
      };
    }

    throw new Error('Invalid admin credentials');
  }
};
