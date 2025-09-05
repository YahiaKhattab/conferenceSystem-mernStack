import React, { useState, useEffect } from 'react';
import axios from 'axios';

const ReviewSubmission = ({ user }) => {
  const [papers, setPapers] = useState([]);
  const [selectedPaper, setSelectedPaper] = useState('');
  const [selectedConferenceId, setSelectedConferenceId] = useState('');
  const [review, setReview] = useState('');
  const [score, setScore] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [submittedReviews, setSubmittedReviews] = useState({}); // Map of paperId to review

  useEffect(() => {
    const fetchAssignedPapers = async () => {
      setLoading(true);
      try {
        const response = await axios.get(`${process.env.REACT_APP_API_URL}/api/assignments/reviewer/${user.id}`, {
          withCredentials: true,
        });
        console.log('Assigned papers data:', response.data);
        setPapers(response.data);

        // Fetch existing reviews for all assigned papers
        if (response.data.length > 0) {
          const reviewPromises = response.data.map(assignment =>
            axios.get(`${process.env.REACT_APP_API_URL}/api/reviews/paper/${assignment.paperId._id}`, {
              withCredentials: true,
            })
          );
          const reviewResponses = await Promise.all(reviewPromises);
          const reviewMap = {};
          reviewResponses.forEach((response, index) => {
            const paperId = response.data[0]?.paperId._id || response.data[0]?.paperId;
            // Check if the current reviewer has already submitted a review
            const reviewerReview = response.data.find(review => review.reviewerId._id === user.id);
            if (reviewerReview) {
              reviewMap[paperId] = reviewerReview;
            }
          });
          setSubmittedReviews(reviewMap);
        }
      } catch (err) {
        console.error('Fetch assigned papers error:', err.response?.data || err.message);
        setError('Failed to fetch assigned papers');
      } finally {
        setLoading(false);
      }
    };

    if (user?.role === 'reviewer') {
      fetchAssignedPapers();
    }
  }, [user]);

  const handlePaperSelect = (paperId, conferenceId) => {
    setSelectedPaper(paperId);
    setSelectedConferenceId(typeof conferenceId === 'object' ? conferenceId._id : conferenceId);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!review.trim()) {
      setError('Review is required');
      return;
    }
    if (!selectedConferenceId) {
      setError('Conference ID is required');
      return;
    }
    setLoading(true);
    try {
      console.log('Submitting review with:', { paperId: selectedPaper, conferenceId: selectedConferenceId, reviewerId: user.id, review, score });
      await axios.post(`${process.env.REACT_APP_API_URL}/api/reviews`, {
        paperId: selectedPaper,
        conferenceId: selectedConferenceId,
        reviewerId: user.id,
        review,
        score,
      }, {
        withCredentials: true,
      });
      setSuccess('Review submitted successfully');
      setError('');
      setSubmittedReviews(prev => ({
        ...prev,
        [selectedPaper]: { paperId: selectedPaper, review, score, reviewerId: { _id: user.id } },
      }));
      setSelectedPaper('');
      setSelectedConferenceId('');
      setReview('');
      setScore('');
    } catch (err) {
      console.error('Submit review error:', err.response?.data || err.message);
      setError(err.response?.data?.msg || 'Failed to submit review');
      setSuccess('');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setSelectedPaper('');
    setSelectedConferenceId('');
    setReview('');
    setScore('');
  };

  // Helper function to determine background color based on score
  const getScoreBackgroundClass = (score) => {
    const numericScore = parseInt(score, 10);
    if (numericScore >= 0 && numericScore <= 3) return 'bg-red-300'; // Dark red for poor
    if (numericScore >= 4 && numericScore <= 4) return 'bg-red-300'; // Light red for fair
    if (numericScore >= 5 && numericScore <= 7) return 'bg-green-200'; // Light green for good
    if (numericScore >= 8 && numericScore <= 10) return 'bg-green-200'; // Dark green for excellent
    return 'bg-white'; // Fallback for invalid scores
  };

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl font-bold text-center text-blue-900 mb-8">Submit Reviews</h2>
        {(error || success) && (
          <div className={`p-4 rounded-lg mb-6 text-center ${error ? 'bg-red-100 border border-red-400 text-red-700' : 'bg-green-100 border border-green-400 text-green-700'}`} role="alert" aria-live="polite">
            {error || success}
          </div>
        )}
        {/* Assigned Papers List */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-blue-900 mb-4">Assigned Papers</h3>
          {loading ? (
            <p className="text-center text-gray-600">Loading...</p>
          ) : papers.length === 0 ? (
            <p className="text-center text-gray-600">No papers assigned to you.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {papers.map((assignment) => {
                const paperId = assignment.paperId._id;
                const conferenceName = typeof assignment.paperId.conferenceId === 'object' 
                  ? assignment.paperId.conferenceId.name || 'N/A'
                  : 'N/A';
                return (
                  <div
                    key={paperId}
                    className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow ${
                      submittedReviews[paperId] ? getScoreBackgroundClass(submittedReviews[paperId].score) : 'bg-white'
                    }`}
                  >
                    <h4 className="text-center text-lg font-medium text-gray-900">{assignment.paperId.title}</h4>
                    <p className="text-sm text-gray-600">ID: {paperId}</p>
                    <p className="text-sm text-gray-600">Conference: {conferenceName}</p>
                    {submittedReviews[paperId] ? (
                      <p className="mt-2 text-sm text-gray-900">
                        Review submitted: Score {submittedReviews[paperId].score}
                      </p>
                    ) : (
                      <button
                        onClick={() => handlePaperSelect(assignment.paperId._id, assignment.paperId.conferenceId)}
                        disabled={loading}
                        className="mt-2 w-full bg-blue-600 text-white py-1 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed text-sm"
                      >
                        Select to Review
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        {/* Review Form Pop-up */}
        {selectedPaper && !submittedReviews[selectedPaper] && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
            <div className="bg-white p-6 rounded-xl shadow-2xl max-w-sm w-full mx-4">
              <h3 className="text-xl font-semibold text-blue-900 mb-4">Review Paper</h3>
              <p className="text-sm text-gray-600 mb-2">Paper: <span className="font-medium">{papers.find(p => p.paperId._id === selectedPaper)?.paperId.title} (ID: {selectedPaper})</span></p>
              <p className="text-sm text-gray-600 mb-4">Conference: {typeof papers.find(p => p.paperId._id === selectedPaper)?.paperId.conferenceId === 'object'
                ? papers.find(p => p.paperId._id === selectedPaper)?.paperId.conferenceId.name || 'N/A'
                : 'N/A'}</p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="review" className="block text-sm font-medium text-gray-700">Review</label>
                  <textarea
                    id="review"
                    value={review}
                    onChange={(e) => setReview(e.target.value)}
                    placeholder="Your review"
                    required
                    className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm h-32 resize-y"
                  />
                </div>
                <div>
                  <label htmlFor="score" className="block text-sm font-medium text-gray-700">Score (0-10)</label>
                  <input
                    id="score"
                    type="number"
                    value={score}
                    onChange={(e) => setScore(e.target.value)}
                    placeholder="Score (0-10)"
                    min="0"
                    max="10"
                    required
                    className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
                  />
                </div>
                <div className="flex space-x-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-1/2 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Submitting...' : 'Submit Review'}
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

export default ReviewSubmission;