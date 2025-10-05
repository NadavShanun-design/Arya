module.exports = (req, res) => {
  res.status(200).json({ 
    message: 'Health check successful!',
    timestamp: new Date().toISOString(),
    status: 'ok',
    project: 'cardio-cluely-no-auth'
  });
};




