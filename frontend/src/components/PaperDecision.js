import React, { useState, useEffect } from 'react';
import axios from 'axios';

const PaperDecision = ({ user }) => {
  const [conferences, setConferences] = useState([]);
  const [papers, setPapers] = useState([]);
  const [selectedPaper, setSelectedPaper] = useState('');
  const [reviews, setReviews] = useState([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [popupError, setPopupError] = useState(''); // New state for pop-up errors
  const [loading, setLoading] = useState(false);
  const [decisions, setDecisions] = useState({}); // Map of paperId to decision

  useEffect(() => {
    const fetchConferencesAndPapers = async () => {
      setLoading(true);
      try {
        const conferencesResponse = await axios.get(`${process.env.REACT_APP_API_URL}/api/conferences`, {
          withCredentials: true,
        });
        console.log('Conferences fetched:', conferencesResponse.data);
        const chairConferences = conferencesResponse.data.filter(conf => conf.chair._id === user.id);
        setConferences(chairConferences);

        const paperPromises = chairConferences.map(conf =>
          axios.get(`${process.env.REACT_APP_API_URL}/api/papers/conference/${conf._id}`, {
            withCredentials: true,
          })
        );
        const paperResponses = await Promise.all(paperPromises);
        const allPapers = paperResponses.flatMap(response => response.data);
        setPapers(allPapers);

        // Fetch existing decisions for all papers
        if (allPapers.length > 0) {
          const paperIds = allPapers.map(paper => paper._id);
          const decisionsResponse = await axios.post(`${process.env.REACT_APP_API_URL}/api/decisions/bulk`,
            { paperIds },
            { withCredentials: true }
          );
          const decisionMap = {};
          decisionsResponse.data.forEach(decision => {
            decisionMap[decision.paperId] = decision;
          });
          setDecisions(decisionMap);
        }
      } catch (err) {
        console.error('Fetch conferences/papers error:', err.response?.data || err.message);
        setError('Failed to fetch conferences or papers');
      } finally {
        setLoading(false);
      }
    };

    if (user?.role === 'chair') {
      fetchConferencesAndPapers();
    }
  }, [user]);

  const fetchReviews = async (paperId) => {
    setLoading(true);
    setReviews([]);
    try {
      const response = await axios.get(`${process.env.REACT_APP_API_URL}/api/reviews/paper/${paperId}`, {
        withCredentials: true,
      });
      console.log('Reviews fetched:', response.data);
      setReviews(response.data);
    } catch (err) {
      console.error('Fetch reviews error:', err.response?.data || err.message);
      setError(err.response?.data?.msg || 'Failed to fetch reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPaper = (paperId) => {
    setSelectedPaper(paperId);
    setError('');
    setSuccess('');
    setPopupError(''); // Clear pop-up error when selecting a new paper
    fetchReviews(paperId);
  };

  const handleCancel = () => {
    setSelectedPaper('');
    setStatus('');
    setReviews([]);
    setPopupError(''); // Clear pop-up error on cancel
  };

  const handleSubmitDecision = async (e) => {
    e.preventDefault();
    setLoading(true);
    setPopupError(''); // Clear previous pop-up error
    try {
      await axios.post(`${process.env.REACT_APP_API_URL}/api/decisions`, {
        paperId: selectedPaper,
        status,
      }, {
        withCredentials: true,
      });
      setSuccess('Decision submitted successfully');
      setPopupError('');
      setDecisions(prev => ({
        ...prev,
        [selectedPaper]: { paperId: selectedPaper, status },
      }));
      setStatus('');
      setSelectedPaper('');
      setReviews([]);
    } catch (err) {
      console.error('Submit decision error:', err.response?.data || err.message);
      setPopupError(err.response?.data?.msg || 'Failed to submit decision');
      setSuccess('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl font-bold text-center text-blue-900 mb-8">Submit Paper Decisions</h2>
        {(error || success) && (
          <div className={`p-4 rounded-lg mb-6 text-center ${error ? 'bg-red-100 border border-red-400 text-red-700' : 'bg-green-100 border border-green-400 text-green-700'}`} role="alert" aria-live="polite">
            {error || success}
          </div>
        )}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-blue-900 mb-4">Papers in Your Conferences</h3>
          {loading ? (
            <p className="text-center text-gray-600">Loading...</p>
          ) : papers.length === 0 ? (
            <p className="text-center text-gray-600">No papers available.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {papers.map((paper) => (
                <div
                  key={paper._id}
                  className={`p-4 rounded-lg shadow-md hover:shadow-lg transition-shadow ${decisions[paper._id]
                    ? decisions[paper._id].status === 'accepted'
                      ? 'bg-green-200'
                      : 'bg-red-300'
                    : 'bg-white'
                    }`}
                >
                  <h4 className="text-center text-lg font-medium text-gray-900">{paper.title}</h4>
                  <p className="text-sm text-gray-600">ID: {paper._id}</p>
                  <p className="text-sm text-gray-600">Conference: {paper.conferenceId?.name || 'N/A'}</p>
                  {decisions[paper._id] ? (
                    <p className="mt-2 text-sm text-gray-900">
                      Decision: {decisions[paper._id].status}
                    </p>
                  ) : (
                    <button
                      onClick={() => handleSelectPaper(paper._id)}
                      disabled={loading}
                      className="mt-2 w-full bg-blue-600 text-white py-1 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed text-sm"
                    >
                      View Reviews
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Decision Form Pop-up */}
        {selectedPaper && !decisions[selectedPaper] && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
            <div className="bg-white p-6 rounded-xl shadow-2xl max-w-sm w-full mx-4">
              <h3 className="text-xl font-semibold text-blue-900 mb-4">Reviews for Paper ID: {selectedPaper}</h3>
              {reviews.length > 0 ? (
                <ul className="mb-6 space-y-4 max-h-60 overflow-y-auto">
                  {reviews.map((review) => (
                    <li key={review._id} className="p-4 bg-gray-100 rounded-lg">
                      <p className="text-sm font-medium text-gray-900">Reviewer: {review.reviewerId.name}</p>
                      <p className="text-sm text-gray-600">Review: {review.review}</p>
                      <p className="text-sm text-gray-600">Score: {review.score}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-center text-gray-600 mb-6">No reviews available for this paper.</p>
              )}
              {popupError && (
                <div className="p-3 rounded-lg mb-4 text-center bg-red-100 border border-red-400 text-red-700" role="alert" aria-live="polite">
                  {popupError}
                </div>
              )}
              <form onSubmit={handleSubmitDecision} className="space-y-4">
                <div>
                  <label htmlFor="status" className="block text-sm font-medium text-gray-700">Decision</label>
                  <select
                    id="status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    required
                    className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
                  >
                    <option value="">Select Decision</option>
                    <option value="accepted">Accept</option>
                    <option value="rejected">Reject</option>
                  </select>
                </div>
                <div className="flex space-x-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-1/2 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Submitting...' : 'Submit Decision'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={loading}
                    className="w-1/2 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400 transition-colors disabled:bg-gray-200 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaperDecision;