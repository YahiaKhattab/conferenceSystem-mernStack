import React from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const Logout = ({ setUser, setError }) => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await axios.post(`${process.env.REACT_APP_API_URL}/api/auth/logout`, {}, { withCredentials: true });
      setUser(null);
      setError('');
      navigate('/login');
    } catch (err) {
      setError('Logout failed');
    }
  };

  return (
    <div className="bg-gray-100 flex items-start justify-center py-12 px-4 sm:px-6 lg:px-8 mt-20">
      <div className="max-w-lg w-full space-y-10 bg-white p-10 rounded-xl shadow-2xl">
        <div>
          <h2 className="text-3xl font-bold text-center text-blue-900">Confirm Logout</h2>
          <p className="mt-2 text-center text-lg text-gray-600">Are you sure you want to log out?</p>
        </div>
        <div className="flex justify-center space-x-4">
          <button
            onClick={handleLogout}
            className="bg-red-600 text-white py-3 px-8 rounded-lg hover:bg-red-700 transition-colors"
          >
            Yes, Logout
          </button>
          <button
            onClick={() => navigate(-1)}
            className="bg-gray-300 text-gray-700 py-3 px-8 rounded-lg hover:bg-gray-400 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default Logout;