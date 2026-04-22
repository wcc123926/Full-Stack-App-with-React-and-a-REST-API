const express = require('express');
const router = express.Router();
const { User, Course } = require('../models');
const authenticateUser = require('../auth-middleware');
const { ValidationError } = require('sequelize');

// asyncHandler Function
const asyncHandler = (cb) => {
  return async (req, res, next) => {
    try {
      await cb(req, res, next);
    } catch (err) {
      // 处理Sequelize验证错误
      if (err instanceof ValidationError) {
        const errors = err.errors.map(e => e.message);
        return res.status(400).json({ errors });
      }
      next(err);
    }
  };
};

// GET /api/users 
router.get('/users', authenticateUser ,asyncHandler(async (req, res) => {
  if (!req.currentUser) {
    return res.status(401).json({ message: 'Unauthorized access' });
  }

  const user = await User.findByPk(req.currentUser.id, {
    attributes: ['id', 'firstName', 'lastName', 'emailAddress']
  });

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  res.status(200).json(user);
}));


// POST /api/users
router.post('/users', asyncHandler(async (req, res) => {
  console.log(req.body);
  if (!req.body.firstName || !req.body.lastName || !req.body.emailAddress || !req.body.password) {
    return res.status(400).json({ message: 'Missing required fields' });
  }
  await User.create(req.body);
  res.setHeader('Location', '/');
  res.status(201).end();
}));

// GET /api/courses 
router.get('/courses', asyncHandler(async (req, res) => {
  const courses = await Course.findAll({
    attributes: ['id', 'title', 'description', 'estimatedTime', 'materialsNeeded'],
    include: [{
      model: User,
      as: 'user',
      attributes: ['id', 'firstName', 'lastName', 'emailAddress']
    }]
  });
  res.status(200).json(courses);
}));

// GET /api/courses/:id 
router.get('/courses/:id', asyncHandler(async (req, res) => {
  const course = await Course.findByPk(req.params.id, {
    attributes: ['id', 'title', 'description', 'estimatedTime', 'materialsNeeded', 'userId'],
    include: [{
      model: User,
      as: 'user',
      attributes: ['id', 'firstName', 'lastName', 'emailAddress']
    }]
  });
  if (course) {
    res.status(200).json(course);
  } else {
    res.status(404).json({ errors: ['Course not found'] });
  }
}));

// POST /api/courses 
router.post('/courses', authenticateUser, asyncHandler(async (req, res) => {
  try {
    const course = await Course.create({
      ...req.body,
      userId: req.currentUser.id
    });
    
    // Send the course ID in the response
    res.status(201).json({ courseId: course.id }); // Ensure this line sends the course ID back
  } catch (error) {
    // 错误已经在asyncHandler中处理，但这里可以添加额外的日志
    console.error('Error creating course:', error);
    throw error; // 重新抛出让asyncHandler处理
  }
}));


// PUT /api/courses/:id 
router.put('/courses/:id', authenticateUser, asyncHandler(async (req, res) => {
  try {
    const course = await Course.findByPk(req.params.id);
    if (course) {
      if (course.userId !== req.currentUser.id) {
        return res.status(403).json({ errors: ['You do not have permission to update this course'] });
      }
      await course.update(req.body);
      res.status(204).end();
    } else {
      res.status(404).json({ errors: ['Course not found'] });
    }
  } catch (error) {
    // 错误已经在asyncHandler中处理，但这里可以添加额外的日志
    console.error('Error updating course:', error);
    throw error; // 重新抛出让asyncHandler处理
  }
}));


// DELETE /api/courses/:id 
router.delete('/courses/:id', authenticateUser, asyncHandler(async (req, res) => {
  const course = await Course.findByPk(req.params.id);
  if (course) {
    if (course.userId !== req.currentUser.id) {
      return res.status(403).json({ errors: ['You do not have permission to delete this course'] });
    }
    await course.destroy();
    res.status(204).end();
  } else {
    res.status(404).json({ errors: ['Course not found'] });
  }
}));

module.exports = router;