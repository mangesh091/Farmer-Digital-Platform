const Post = require('../models/Post');

// @desc    Create new post
// @route   POST /api/forum
exports.createPost = async (req, res) => {
  try {
    req.body.author = req.user.id;
    const post = await Post.create(req.body);
    res.status(201).json({ success: true, data: post });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get all posts
// @route   GET /api/forum
exports.getPosts = async (req, res) => {
  try {
    const posts = await Post.find()
      .populate('author', 'name')
      .populate('comments.author', 'name')
      .sort('-createdAt');
    res.status(200).json({ success: true, count: posts.length, data: posts });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get single post
// @route   GET /api/forum/:id
exports.getPost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'name')
      .populate('comments.author', 'name');
    
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    res.status(200).json({ success: true, data: post });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update post
// @route   PUT /api/forum/:id
exports.updatePost = async (req, res) => {
  try {
    let post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Make sure user is post author
    if (post.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ message: 'Not authorized to update this post' });
    }

    post = await Post.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({ success: true, data: post });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Delete post
// @route   DELETE /api/forum/:id
exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Make sure user is post author
    if (post.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ message: 'Not authorized to delete this post' });
    }

    await post.deleteOne();
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Add comment to post
// @route   POST /api/forum/:id/comments
exports.addComment = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const comment = {
      text: req.body.text,
      author: req.user.id
    };

    post.comments.push(comment);
    await post.save();

    const updatedPost = await Post.findById(req.params.id)
      .populate('author', 'name')
      .populate('comments.author', 'name');

    res.status(200).json({ success: true, data: updatedPost });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Like/Unlike post
// @route   PUT /api/forum/:id/like
exports.toggleLike = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if post has already been liked by user
    const liked = post.likes.includes(req.user.id);
    
    if (liked) {
      // Remove like
      post.likes = post.likes.filter(like => like.toString() !== req.user.id);
    } else {
      // Add like
      post.likes.push(req.user.id);
    }

    await post.save();
    res.status(200).json({ success: true, data: post });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};