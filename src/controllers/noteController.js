const Note = require('../models/Note');
const activityBus = require('../events/activityBus');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createNote = async (req, res, next) => {
  try {
    const { title, content, tag, pinned } = req.body;

    if (!title || !content) {
      return res
        .status(400)
        .json({ message: 'Both title and content are required' });
    }

    const note = await Note.create({
      title: String(title).trim(),
      content: String(content).trim(),
      tag: tag ? String(tag).trim().toLowerCase() : 'general',
      pinned: Boolean(pinned),
      owner: req.user.id,
    });

    activityBus.emit('note:created', {
      noteId: note._id.toString(),
      ownerId: req.user.id,
      title: note.title,
    });

    return res.status(201).json({ note });
  } catch (err) {
    return next(err);
  }
};

const listNotes = async (req, res, next) => {
  try {
    const { tag, search, pinned, scope } = req.query;
    const filter = {};

    if (!(req.user.role === 'admin' && scope === 'all')) {
      filter.owner = req.user.id;
    }

    if (tag) {
      filter.tag = String(tag).trim().toLowerCase();
    }

    if (pinned === 'true' || pinned === 'false') {
      filter.pinned = pinned === 'true';
    }

    if (search) {
      const safePattern = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ title: safePattern }, { content: safePattern }];
    }

    const notes = await Note.find(filter).sort({ pinned: -1, updatedAt: -1 });
    return res.status(200).json({ count: notes.length, notes });
  } catch (err) {
    return next(err);
  }
};

const getNoteById = async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'admin'
        ? { _id: req.params.id }
        : { _id: req.params.id, owner: req.user.id };

    const note = await Note.findOne(filter);
    if (!note) {
      return res.status(404).json({ message: 'Note not found or unauthorized' });
    }

    return res.status(200).json({ note });
  } catch (err) {
    return next(err);
  }
};

const updateNote = async (req, res, next) => {
  try {
    const updates = {};
    const { title, content, tag, pinned } = req.body;

    if (title !== undefined) updates.title = String(title).trim();
    if (content !== undefined) updates.content = String(content).trim();
    if (tag !== undefined) updates.tag = String(tag).trim().toLowerCase();
    if (pinned !== undefined) updates.pinned = Boolean(pinned);

    if (Object.keys(updates).length === 0) {
      return res
        .status(400)
        .json({ message: 'Provide at least one field to update' });
    }

    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      updates,
      { new: true, runValidators: true }
    );

    if (!note) {
      return res.status(404).json({ message: 'Note not found or unauthorized' });
    }

    activityBus.emit('note:updated', {
      noteId: note._id.toString(),
      ownerId: req.user.id,
    });

    return res.status(200).json({ note });
  } catch (err) {
    return next(err);
  }
};

const deleteNote = async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'admin'
        ? { _id: req.params.id }
        : { _id: req.params.id, owner: req.user.id };

    const note = await Note.findOneAndDelete(filter);
    if (!note) {
      return res.status(404).json({ message: 'Note not found or unauthorized' });
    }

    activityBus.emit('note:deleted', {
      noteId: note._id.toString(),
      actorId: req.user.id,
      actorRole: req.user.role,
    });

    return res.status(200).json({
      message: 'Note deleted successfully',
      id: note._id,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createNote,
  listNotes,
  getNoteById,
  updateNote,
  deleteNote,
};
