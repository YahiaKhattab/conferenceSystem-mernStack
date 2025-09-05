import React, { useState, useEffect } from 'react';
import axios from 'axios';

const PaperSubmission = ({ user }) => {
  const [conferences, setConferences] = useState([]);
  const [title, setTitle] = useState('');
  const [selectedConference, setSelectedConference] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchConferences = async () => {
      try {
        const response = await axios.get(`${process.env.REACT_APP_API_URL}/api/conferences`, {
          withCredentials: true,
        });
        // Filter out conferences with past deadlines
        const currentDate = new Date();
        const activeConferences = response.data.filter(
          (conference) => new Date(conference.submissionDeadline) > currentDate
        );
        setConferences(activeConferences);
      } catch (err) {
        setError(err.response?.data?.msg || 'Failed to fetch conferences');
      }
    };
    fetchConferences();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    if (!selectedConference) {
      setError('Please select a conference');
      setLoading(false);
      return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('conferenceId', selectedConference);
    if (file) {
      formData.append('file', file);
    }

    for (let [key, value] of formData.entries()) {
      console.log(`${key}: ${value}`);
    }

    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/api/papers`,
        formData,
        {
          withCredentials: true,
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      setSuccess(response.data.msg);
      setTitle('');
      setSelectedConference('');
      setFile(null);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to submit paper');
    } finally {
      setLoading(false);
    }
  };

  // Check if the selected conference's deadline has passed
  const selectedConferenceData = conferences.find(
    (conf) => conf._id === selectedConference
  );
  const isDeadlinePassed =
    selectedConferenceData &&
    new Date(selectedConferenceData.submissionDeadline) <= new Date();

  if (!user || user.role !== 'author') {
    return <p className="text-center text-red-700 text-lg">You must be logged in as an author to submit a paper.</p>;
  }

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <h2 className="text-3xl font-bold text-center text-blue-900 mb-8">Submit a Paper</h2>
        {(error || success) && (
          <div className={`p-4 rounded-lg mb-6 text-center ${error ? 'bg-red-100 border border-red-400 text-red-700' : 'bg-green-100 border border-green-400 text-green-700'}`} role="alert" aria-live="polite">
            {error || success}
          </div>
        )}
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700">Title</label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
                placeholder="Enter paper title"
              />
            </div>
            <div>
              <label htmlFor="conference" className="block text-sm font-medium text-gray-700">Conference</label>
              <select
                id="conference"
                value={selectedConference}
                onChange={(e) => setSelectedConference(e.target.value)}
                required
                disabled={conferences.length === 0}
                className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
              >
                <option value="">Select a conference</option>
                {conferences.map((conference) => (
                  <option key={conference._id} value={conference._id}>
                    {conference.name} (Deadline: {new Date(conference.submissionDeadline).toLocaleDateString()})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="file" className="block text-sm font-medium text-gray-700">Paper File (PDF)</label>
              <input
                id="file"
                type="file"
                accept="application/pdf"
                onChange={(e) => setFile(e.target.files[0])}
                required
                className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
              />
            </div>
            <button
              type="submit"
              disabled={loading || isDeadlinePassed}
              className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed"
            >
              {loading ? 'Submitting...' : 'Submit Paper'}
            </button>
            {isDeadlinePassed && selectedConference && (
              <p className="mt-2 text-center text-red-700 text-sm">Submission deadline has passed for this conference.</p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

export default PaperSubmission;