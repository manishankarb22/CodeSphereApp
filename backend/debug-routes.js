const express = require('express');
const router = express.Router();

console.log('Loading controller...');
try {
  const smartLearningController = require('./controllers/smartLearningController');
  console.log('Controller loaded successfully');
  console.log('getAdaptiveDashboard type:', typeof smartLearningController.getAdaptiveDashboard);
  
  console.log('Loading auth middleware...');
  const auth = require('./middleware/auth');
  console.log('Auth loaded, type:', typeof auth);
  
  console.log('Setting up route...');
  router.get('/dashboard', auth, smartLearningController.getAdaptiveDashboard);
  console.log('Route setup complete');
  
} catch (error) {
  console.error('Error during setup:', error.message);
  console.error(error.stack);
}

module.exports = router;
