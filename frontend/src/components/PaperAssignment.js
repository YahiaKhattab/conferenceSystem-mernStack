import React, { useState, useEffect } from 'react';
import axios from 'axios';

const PaperAssignment = ({ user }) => {
  const [conferences, setConferences] = useState([]);
  const [papers, setPapers] = useState([]);
  const [reviewers, setReviewers] = useState([]);
  const [selectedPaper, setSelectedPaper] = useState('');
  const [selectedReviewer, setSelectedReviewer] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [popupError, setPopupError] = useState(''); // New state for pop-up errors
  const [loading, setLoading] = useState(false);
  const [assignments, setAssignments] = useState({});

  useEffect(() => {
    const fetchConferencesAndPapers = async () => {
      setLoading(true);
      try {
        // Fetch conferences
        let conferencesResponse;
        try {
          conferencesResponse = await axios.get(`${process.env.REACT_APP_API_URL}/api/conferences`, {
            withCredentials: true,
          });
        } catch (err) {
          console.error('Error fetching conferences:', err.response?.data || err.message);
          throw new Error('Failed to fetch conferences');
        }
        const chairConferences = conferencesResponse.data.filter(conf => conf.chair._id === user.id);
        console.log('Chair conferences:', chairConferences);
        setConferences(chairConferences);

        if (chairConferences.length === 0) {
          setError('No conferences found for this chair');
          setPapers([]);
          return;
        }

        // Fetch papers for each conference
        const paperPromises = chairConferences.map(async (conf) => {
          try {
            const response = await axios.get(`${process.env.REACT_APP_API_URL}/api/papers/conference/${conf._id}`, {
              withCredentials: true,
            });
            return response.data.map(paper => ({ ...paper, conferenceId: conf._id.toString() }));
          } catch (err) {
            console.error(`Error fetching papers for conference ${conf._id}:`, err.response?.data || err.message);
            return [];
          }
        });
        const paperResponses = await Promise.all(paperPromises);
        const allPapers = paperResponses.flat();
        console.log('All papers:', allPapers);

        // Filter papers
        const conferenceIds = chairConferences.map(conf => conf._id.toString());
        const filteredPapers = allPapers.filter(paper => conferenceIds.includes(paper.conferenceId.toString()));
        console.log('Filtered papers:', filteredPapers);
        setPapers(filteredPapers);

        if (filteredPapers.length === 0) {
          setError('No papers found in your conferences');
        }

        // Fetch assignments
        const assignmentPromises = filteredPapers.map(async (paper) => {
          try {
            const response = await axios.get(`${process.env.REACT_APP_API_URL}/api/assignments/paper/${paper._id}`, {
              withCredentials: true,
            });
            return { paperId: paper._id, assignments: response.data };
          } catch (err) {
            console.error(`Error fetching assignments for paper ${paper._id}:`, err.response?.data || err.message);
            return { paperId: paper._id, assignments: [] };
          }
        });
        const assignmentResponses = await Promise.all(assignmentPromises);
        const assignmentMap = {};
        assignmentResponses.forEach(({ paperId, assignments }) => {
          assignmentMap[paperId] = assignments;
        });
        setAssignments(assignmentMap);
      } catch (err) {
        console.error('Fetch error:', err.message);
        setError(err.message || 'Failed to fetch conferences or papers');
      } finally {
        setLoading(false);
      }
    };

    const fetchReviewers = async () => {
      try {
        const response = await axios.get(`${process.env.REACT_APP_API_URL}/api/auth/reviewers`, {
          withCredentials: true,
        });
        setReviewers(response.data);
        if (response.data.length === 0) {
          setError('No reviewers available');
        }
      } catch (err) {
        console.error('Error fetching reviewers:', err.response?.data || err.message);
        setError('Failed to fetch reviewers');
      }
    };

    if (user?.role === 'chair') {
      fetchConferencesAndPapers();
      fetchReviewers();
    }
  }, [user]);

  const handleAssign = async (e) => {
    e.preventDefault();
    setLoading(true);
    setPopupError(''); // Clear previous pop-up error
    try {
      const paperConference = conferences.find(conf => conf._id.toString() === selectedPaperDetails.conferenceId.toString());
      if (!paperConference) {
        setPopupError('Conference not found for this paper');
        setLoading(false);
        return;
      }
      const currentDate = new Date();
      const deadline = new Date(paperConference.submissionDeadline);

      console.log('Current Date:', currentDate.toISOString());
      console.log('Deadline:', deadline.toISOString());
      console.log('Can Assign:', currentDate > deadline);

      if (currentDate <= deadline) {
        setPopupError('Cannot assign paper: Conference submission deadline has not passed yet');
        setLoading(false);
        return;
      }

      await axios.post(`${process.env.REACT_APP_API_URL}/api/assignments`,
        { paperId: selectedPaper, reviewerId: selectedReviewer },
        { withCredentials: true }
      );
      setSuccess('Paper assigned successfully');
      setPopupError('');

      const assignmentResponse = await axios.get(`${process.env.REACT_APP_API_URL}/api/assignments/paper/${selectedPaper}`, {
        withCredentials: true,
      });
      setAssignments(prev => ({
        ...prev,
        [selectedPaper]: assignmentResponse.data,
      }));

      setSelectedPaper('');
      setSelectedReviewer('');
    } catch (err) {
      setPopupError(err.response?.data?.msg || 'Assignment failed');
      setSuccess('');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setSelectedPaper('');
    setSelectedReviewer('');
    setPopupError(''); // Clear pop-up error on cancel
  };

  const selectedPaperDetails = papers.find(paper => paper._id === selectedPaper);
  const selectedReviewerDetails = reviewers.find(reviewer => reviewer._id === selectedReviewer);

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl font-bold text-center text-blue-900 mb-8">Assign Papers to Reviewers</h2>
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
            <p className="text-center text-gray-600">No papers available to assign.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {papers.map((paper) => {
                const paperConference = conferences.find(conf => conf._id.toString() === paper.conferenceId.toString());
                const currentDate = new Date();
                const deadline = new Date(paperConference?.submissionDeadline);
                const canAssignPaper = paperConference && currentDate > deadline;
                return (
                  <div
                    key={paper._id}
                    className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow ${
                      selectedPaper === paper._id ? 'bg-green-200' : canAssignPaper ? 'bg-white' : 'bg-red-300'
                    }`}
                  >
                    <h4 className="text-center text-lg font-medium text-gray-900">{paper.title}</h4>
                    <p className="text-sm text-gray-600">
                      Conference: {paperConference ? paperConference.name : 'N/A'}
                    </p>
                    <p className="text-sm text-gray-600">ID: {paper._id}</p>
                    <p className="text-sm text-gray-600">
                      Deadline: {paperConference ? new Date(paperConference.submissionDeadline).toLocaleString() : 'N/A'}
                    </p>
                    <p className="text-sm text-gray-600">Assigned to: {assignments[paper._id]?.length > 0
                      ? assignments[paper._id].map(assignment => assignment.reviewerId.name).join(', ')
                      : 'None'}</p>
                    {paperConference && !canAssignPaper ? (
                      <p className="mt-2 text-sm font-bold text-black">
                        Assignment disabled until after deadline.
                      </p>
                    ) : (
                      <button
                        onClick={() => setSelectedPaper(paper._id)}
                        disabled={loading || !paperConference}
                        className="mt-2 w-full bg-blue-600 text-white py-1 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed text-sm active:scale-95 active:shadow-inner"
                      >
                        {assignments[paper._id]?.length > 0 ? 'Assign More Reviewers' : 'Select for Assignment'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-blue-900 mb-4">Available Reviewers</h3>
          {reviewers.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {reviewers.map((reviewer) => (
                <div
                  key={reviewer._id}
                  className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow ${
                    selectedReviewer === reviewer._id ? 'bg-green-200' : 'bg-white'
                  }`}
                >
                  <h4 className="text-lg font-medium text-gray-900">{reviewer.name}</h4>
                  <p className="text-sm text-gray-600">{reviewer.email}</p>
                  <button
                    onClick={() => setSelectedReviewer(reviewer._id)}
                    disabled={loading}
                    className="mt-2 w-full bg-blue-600 text-white py-1 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed text-sm active:scale-95 active:shadow-inner"
                  >
                    Select Reviewer
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-600">No reviewers available.</p>
          )}
        </div>

        {/* Floating Confirmation Card */}
        {selectedPaper && selectedReviewer && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
            <div className="bg-white p-6 rounded-xl shadow-2xl max-w-md w-full mx-4">
              <h3 className="text-xl font-semibold text-blue-900 mb-4">Confirm Assignment</h3>
              <p className="text-sm text-gray-600 mb-2">
                Paper: <span className="font-medium">{selectedPaperDetails?.title} (ID: {selectedPaper})</span>
              </p>
              <p className="text-sm text-gray-600 mb-4">
                Reviewer: <span className="font-medium">{selectedReviewerDetails?.name} ({selectedReviewerDetails?.email})</span>
              </p>
              {popupError && (
                <div className="p-3 rounded-lg mb-4 text-center bg-red-100 border border-red-400 text-red-700" role="alert" aria-live="polite">
                  {popupError}
                </div>
              )}
              <form onSubmit={handleAssign} className="space-y-4">
                <div className="flex space-x-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-1/2 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Assigning...' : 'Confirm Assignment'}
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

export default PaperAssignment;