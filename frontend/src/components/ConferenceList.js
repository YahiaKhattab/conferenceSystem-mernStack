import React, { useState, useEffect } from 'react';
import axios from 'axios';

const ConferenceList = ({ user }) => {
  const [conferences, setConferences] = useState([]);
  const [name, setName] = useState('');
  const [submissionDeadline, setSubmissionDeadline] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState(null); // Track conference to delete

  useEffect(() => {
    const fetchConferences = async () => {
      setLoading(true);
      try {
        const response = await axios.get(`${process.env.REACT_APP_API_URL}/api/conferences`, {
          withCredentials: true,
        });
        // Sort conferences by submissionDeadline in ascending order
        const sortedConferences = [...response.data].sort((a, b) => {
          return new Date(a.submissionDeadline) - new Date(b.submissionDeadline);
        });
        setConferences(sortedConferences);
        setError('');
      } catch (err) {
        setError('Failed to fetch conferences');
      } finally {
        setLoading(false);
      }
    };
    fetchConferences();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!user) {
      setError('Please login to create a conference');
      return;
    }
    setLoading(true);
    try {
      const response = await axios.post(`${process.env.REACT_APP_API_URL}/api/conferences`, 
        { name, submissionDeadline },
        { withCredentials: true }
      );
      setConferences([...conferences, response.data]);
      setSuccess('Conference created successfully');
      setError('');
      setName('');
      setSubmissionDeadline('');
    } catch (err) {
      setError(err.response?.data?.msg || 'Creation failed');
      setSuccess('');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (conferenceId) => {
    setLoading(true);
    try {
      console.log(`Deleting conference ${conferenceId}`);
      await axios.delete(`${process.env.REACT_APP_API_URL}/api/conferences/${conferenceId}`, {
        withCredentials: true,
      });
      setConferences(conferences.filter(conf => conf._id !== conferenceId));
      setSuccess('Conference and related data deleted successfully');
      setError('');
    } catch (err) {
      console.error('Deletion error:', err.response?.data || err.message);
      setError(err.response?.data?.msg || 'Failed to delete conference');
      setSuccess('');
    } finally {
      setLoading(false);
      setDeleteConfirmation(null); // Close the confirmation pop-up
    }
  };

  const confirmDelete = (conf) => {
    setDeleteConfirmation(conf);
  };

  const cancelDelete = () => {
    setDeleteConfirmation(null);
  };

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-3xl font-bold text-center text-blue-900 mb-8">Conferences</h2>
        {(error || success) && (
          <div className={`p-4 rounded-lg mb-6 text-center ${error ? 'bg-red-100 border border-red-400 text-red-700' : 'bg-green-100 border border-green-400 text-green-700'}`} role="alert" aria-live="polite">
            {error || success}
          </div>
        )}
        {/* Create Conference Form (Chairs Only) */}
        {user?.role === 'chair' && (
          <div className="bg-white p-6 rounded-xl shadow-lg mb-8">
            <h3 className="text-xl font-semibold text-blue-900 mb-4">Create a New Conference</h3>
            <form onSubmit={handleCreate} className="space-y-6">
              <div>
                <label htmlFor="conf-name" className="block text-sm font-medium text-gray-700">Conference Name</label>
                <input
                  id="conf-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
                  placeholder="Enter conference name"
                />
              </div>
              <div>
                <label htmlFor="deadline" className="block text-sm font-medium text-gray-700">Submission Deadline</label>
                <input
                  id="deadline"
                  type="datetime-local"
                  value={submissionDeadline}
                  onChange={(e) => setSubmissionDeadline(e.target.value)}
                  required
                  className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating...' : 'Create Conference'}
              </button>
            </form>
          </div>
        )}
        {/* Conference List */}
        <div>
          {loading ? (
            <p className="text-center text-gray-600">Loading...</p>
          ) : conferences.length === 0 ? (
            <p className="text-center text-gray-600">No conferences available.</p>
          ) : (
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Submission Deadline</th>
                    {user?.role === 'chair' && (
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {conferences.map((conf) => {
                    const deadline = new Date(conf.submissionDeadline);
                    const isPastDeadline = deadline < new Date();
                    const isChairConference = user && conf.chair && conf.chair._id === user.id;
                    return (
                      <tr key={conf._id} className={`hover:bg-gray-50 ${isPastDeadline ? 'bg-red-200 hover:bg-red-500' : 'hover:bg-green-100'}`}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {conf.name}
                          {isChairConference && (
                            <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              Your Conference
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{conf._id}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {deadline.toLocaleString()}
                        </td>
                        {user?.role === 'chair' && (
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {isChairConference && (
                              <button
                                onClick={() => confirmDelete(conf)}
                                disabled={loading}
                                className="bg-red-600 text-white px-3 py-1 rounded-lg hover:bg-red-700 transition-colors disabled:bg-red-400 disabled:cursor-not-allowed"
                              >
                                Delete
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {/* Delete Confirmation Pop-up */}
        {deleteConfirmation && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
            <div className="bg-white p-6 rounded-xl shadow-2xl max-w-sm w-full mx-4">
              <h3 className="text-xl font-semibold text-blue-900 mb-4">Confirm Deletion</h3>
              <p className="text-sm text-gray-600 mb-4">
                Are you sure you want to delete the conference "<span className="font-medium">{deleteConfirmation.name}</span>"? This will also delete all related papers, assignments, reviews, and decisions.
              </p>
              <div className="flex space-x-4">
                <button
                  onClick={() => handleDelete(deleteConfirmation._id)}
                  disabled={loading}
                  className="w-1/2 bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 transition-colors disabled:bg-red-400 disabled:cursor-not-allowed"
                >
                  {loading ? 'Deleting...' : 'Delete'}
                </button>
                <button
                  onClick={cancelDelete}
                  disabled={loading}
                  className="w-1/2 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400 transition-colors disabled:bg-gray-200 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ConferenceList;