import React, { useState, useEffect } from 'react';
import axios from 'axios';

const RoleManagement = ({ user }) => {
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState('author');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);

  useEffect(() => {
    const fetchUsers = async () => {
      setUsersLoading(true);
      try {
        const response = await axios.get(`${process.env.REACT_APP_API_URL}/api/auth/users`, {
          withCredentials: true,
        });
        // Define role priority for sorting
        const rolePriority = {
          admin: 1,
          chair: 2,
          reviewer: 3,
          author: 4,
        };
        // Sort users by role priority, then by name alphabetically within each role
        const sortedUsers = response.data.sort((a, b) => {
          const roleA = rolePriority[a.role] || 5; // Default to 5 if role is unknown
          const roleB = rolePriority[b.role] || 5;
          if (roleA !== roleB) {
            return roleA - roleB; // Sort by role priority
          }
          return a.name.localeCompare(b.name); // Sort alphabetically by name within same role
        });
        setUsers(sortedUsers);
      } catch (err) {
        setError('Failed to fetch users');
      } finally {
        setUsersLoading(false);
      }
    };

    if (user?.role === 'admin') {
      fetchUsers();
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      setError('Please login to manage roles');
      return;
    }
    setLoading(true);
    try {
      const response = await axios.post(`${process.env.REACT_APP_API_URL}/api/auth/assign-role`, 
        { userId, role },
        { withCredentials: true }
      );
      setSuccess(response.data.msg);
      setError('');
      setUserId('');
      setRole('author');
    } catch (err) {
      setError(err.response?.data?.msg || 'Role assignment failed');
      setSuccess('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl font-bold text-center text-blue-900 mb-8">Manage Roles</h2>
        {(error || success) && (
          <div className={`p-4 rounded-lg mb-6 text-center ${error ? 'bg-red-100 border border-red-400 text-red-700' : 'bg-green-100 border border-green-400 text-green-700'}`} role="alert" aria-live="polite">
            {error || success}
          </div>
        )}
        <div className="bg-white p-8 rounded-xl shadow-lg">
          <form onSubmit={handleSubmit} className="space-y-8">
            <div>
              <label htmlFor="userId" className="block text-sm font-medium text-gray-700">User</label>
              <select
                id="userId"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                required
                className="mt-1 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
                disabled={usersLoading}
              >
                <option value="">Select a user</option>
                {usersLoading ? (
                  <option value="" disabled>Loading users...</option>
                ) : (
                  users.map((user) => (
                    <option key={user._id} value={user._id}>
                      {user.name} ({user.role})
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label htmlFor="role" className="block text-sm font-medium text-gray-700">Role</label>
              <select
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="mt-1 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
              >
                <option value="author">Author</option>
                <option value="chair">Chair</option>
                <option value="reviewer">Reviewer</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={user?.role !== 'admin' || loading || usersLoading }
              className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed"
            >
              {loading ? 'Assigning...' : 'Assign Role'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default RoleManagement;