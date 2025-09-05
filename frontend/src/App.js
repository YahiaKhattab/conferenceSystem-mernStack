import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import axios from 'axios';
import Login from './components/Login';
import Register from './components/Register';
import ConferenceList from './components/ConferenceList';
import PaperSubmission from './components/PaperSubmission';
import RoleManagement from './components/RoleManagement';
import ReviewSubmission from './components/ReviewSubmission';
import PaperDecision from './components/PaperDecision';
import PaperAssignment from './components/PaperAssignment';
import Logout from './components/Logout';

function App() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await axios.get(`${process.env.REACT_APP_API_URL}/api/auth/me`, { withCredentials: true });
        setUser(response.data);
        setError('');
      } catch (err) {
        setUser(null);
        if (err.response?.status === 401) {
          setError('Session expired, please log in again');
          window.location.href = '/login';
        }
      }
    };
    fetchUser();
  }, []);

  return (
    <Router>
      <div className="min-h-screen bg-gray-100">
        <nav className="bg-blue-900 shadow-md py-4 relative">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="absolute left-4 top-1/2 transform -translate-y-1/2">
              {user ? (
                <span className="inline-block bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium shadow-sm">
                  Logged in as {user.email} ({user.role})
                </span>
              ) : (
                <span className="inline-block bg-red-100 text-red-700 px-3 py-1 rounded-full text-sm font-medium shadow-sm">
                  Not logged in
                </span>
              )}
            </div>

            <ul className="flex flex-wrap gap-6 items-center justify-center">
              {!user && (
                <>
                  <li><Link to="/login" className="text-white hover:text-green-500 font-medium">Login</Link></li>
                  <li><Link to="/register" className="text-white hover:text-green-500 font-medium">Register</Link></li>
                </>
              )}
              <li><Link to="/conference" className="text-white hover:text-green-500 font-medium">Conferences</Link></li>
              {user?.role === 'author' && <li><Link to="/submit-paper" className="text-white hover:text-green-500 font-medium">Submit Paper</Link></li>}
              {user?.role === 'admin' && <li><Link to="/manage-roles" className="text-white hover:text-green-500 font-medium">Manage Roles</Link></li>}
              {user?.role === 'chair' && <li><Link to="/assign-paper" className="text-white hover:text-green-500 font-medium">Assign Papers</Link></li>}
              {user?.role === 'chair' && <li><Link to="/decisions" className="text-white hover:text-green-500 font-medium">Make Decisions</Link></li>}
              {user?.role === 'reviewer' && <li><Link to="/reviews" className="text-white hover:text-green-500 font-medium">Submit Reviews</Link></li>}
              {user && <li><Link to="/logout" className="text-red-600 hover:text-red-800 font-medium">Logout</Link></li>}
            </ul>
          </div>
        </nav>
        <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <h1 className="text-5xl font-bold text-center text-blue-900 mb-6">Conference System </h1>
          {error && (
            <div className="p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg text-center mx-auto max-w-md" role="alert" aria-live="polite">
              {error}
            </div>
          )}
          <Routes>
            <Route path="/login" element={<Login setUser={setUser} setError={setError} />} />
            <Route path="/register" element={<Register setUser={setUser} setError={setError} />} />
            <Route path="/conference" element={<ConferenceList user={user} />} />
            <Route path="/submit-paper" element={<PaperSubmission user={user} />} />
            <Route path="/manage-roles" element={<RoleManagement user={user} />} />
            <Route path="/reviews" element={<ReviewSubmission user={user} />} />
            <Route path="/decisions" element={<PaperDecision user={user} />} />
            <Route path="/assign-paper" element={<PaperAssignment user={user} />} />
            <Route path="/logout" element={<Logout setUser={setUser} setError={setError} />} />
            <Route path="/" element={<div className="text-center"><h2 className="text-4xl font-semibold text-blue-900">Welcome</h2></div>} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;