const express = require('express');
const router = express.Router();
const {
  createArticle,
  getArticles,
  getArticle,
  updateArticle,
  deleteArticle,
  searchArticles
} = require('../controllers/knowledge');
const { protect, authorize } = require('../middleware/auth');

router
  .route('/')
  .get(getArticles)
  .post(protect, createArticle);

router.route('/search').get(searchArticles);

router
  .route('/:id')
  .get(getArticle)
  .put(protect, updateArticle)
  .delete(protect, deleteArticle);

module.exports = router;