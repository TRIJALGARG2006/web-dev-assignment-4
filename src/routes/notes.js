const express = require('express');
const {
  createNote,
  listNotes,
  getNoteById,
  updateNote,
  deleteNote,
} = require('../controllers/noteController');
const { requireAuth, validateObjectId } = require('../middleware/authenticate');

const router = express.Router();

router.use(requireAuth);

router.post('/', createNote);
router.get('/', listNotes);
router.get('/:id', validateObjectId('id'), getNoteById);
router.put('/:id', validateObjectId('id'), updateNote);
router.delete('/:id', validateObjectId('id'), deleteNote);

module.exports = router;
