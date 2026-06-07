const Article = require('../models/Article');

// @desc    Create new article
// @route   POST /api/knowledge
exports.createArticle = async (req, res) => {
  try {
    req.body.author = req.user.id;
    const article = await Article.create(req.body);
    res.status(201).json({ success: true, data: article });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get all articles
// @route   GET /api/knowledge
exports.getArticles = async (req, res) => {
  try {
    // Build query
    const query = Article.find().populate('author', 'name');

    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const total = await Article.countDocuments();

    query.skip(startIndex).limit(limit);

    // Execute query
    const articles = await query;

    // Pagination result
    const pagination = {};

    if (endIndex < total) {
      pagination.next = {
        page: page + 1,
        limit
      };
    }

    if (startIndex > 0) {
      pagination.prev = {
        page: page - 1,
        limit
      };
    }

    res.status(200).json({
      success: true,
      count: articles.length,
      pagination,
      data: articles
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get single article
// @route   GET /api/knowledge/:id
exports.getArticle = async (req, res) => {
  try {
    const article = await Article.findById(req.params.id).populate('author', 'name');
    
    if (!article) {
      return res.status(404).json({ message: 'Article not found' });
    }

    // Increment views
    article.views += 1;
    await article.save();

    res.status(200).json({ success: true, data: article });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update article
// @route   PUT /api/knowledge/:id
exports.updateArticle = async (req, res) => {
  try {
    let article = await Article.findById(req.params.id);
    if (!article) {
      return res.status(404).json({ message: 'Article not found' });
    }

    // Make sure user is article author or admin
    if (article.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ message: 'Not authorized to update this article' });
    }

    article = await Article.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({ success: true, data: article });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Delete article
// @route   DELETE /api/knowledge/:id
exports.deleteArticle = async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) {
      return res.status(404).json({ message: 'Article not found' });
    }

    // Make sure user is article author or admin
    if (article.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ message: 'Not authorized to delete this article' });
    }

    await article.deleteOne();
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Search articles
// @route   GET /api/knowledge/search
exports.searchArticles = async (req, res) => {
  try {
    const { query, category, tags } = req.query;
    
    const searchQuery = {};
    
    if (query) {
      searchQuery.$or = [
        { title: { $regex: query, $options: 'i' } },
        { content: { $regex: query, $options: 'i' } }
      ];
    }
    
    if (category) {
      searchQuery.category = category;
    }
    
    if (tags) {
      searchQuery.tags = { $in: tags.split(',') };
    }
    
    const articles = await Article.find(searchQuery)
      .populate('author', 'name')
      .sort('-createdAt');
      
    res.status(200).json({
      success: true,
      count: articles.length,
      data: articles
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};