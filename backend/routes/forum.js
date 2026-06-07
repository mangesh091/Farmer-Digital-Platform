const express = require('express');
const router = express.Router();
const {
  createPost,
  getPosts,
  getPost,
  updatePost,
  deletePost,
  addComment,
  toggleLike
} = require('../controllers/forum');
const { protect } = require('../middleware/auth');

router
  .route('/')
  .get(getPosts)
  .post(protect, createPost);

router
  .route('/:id')
  .get(getPost)
  .put(protect, updatePost)
  .delete(protect, deletePost);

router.route('/:id/comments').post(protect, addComment);
router.route('/:id/like').put(protect, toggleLike);

module.exports = router;