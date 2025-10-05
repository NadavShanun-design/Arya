module.exports = (req, res) => { 
  res.status(200).json({ 
    message: "CardioClue.ly API is working!", 
    timestamp: new Date().toISOString(), 
    service: "CardioClue.ly API" 
  }); 
};




