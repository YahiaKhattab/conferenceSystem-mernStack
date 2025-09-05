const restrictTo = (...roles) => {
    return (req, res, next) => {
      if (!req.session.user || !roles.includes(req.session.user.role)) {
        return res.status(403).json({ msg: 'Access denied' });
      }
      req.user = req.session.user;
      next();
    };
  };

  const auth = (req, res, next) => {
    if (!req.session.user) {
      return res.status(401).json({ msg: 'Not authenticated' });
    }
    req.user = req.session.user;
    next();
  };

  module.exports = { auth, restrictTo };