import express, { Router } from 'express';

const router: Router = express.Router();

// Example route for media (you can expand this as needed)
router.get('/', (req, res) => {
  res.json({ message: 'Media route is working.' });
});

export default router;
