const express = require('express');
const router = express.Router();
const Todo = require('../models/Todo');
const authMiddleware = require('../middleware/authMiddleware');
const cacheMiddleware = require('../middleware/cacheMiddleware');
const { invalidateUserTodosCache } = require('../helpers/cacheInvalidator');

// All routes here are protected
router.use(authMiddleware);

// ─────────────────────────────────────────────────────────────────────────────
// GET all todos for a user
// Cache hit  → served from Redis (fast)
// Cache miss → fetched from MongoDB, then stored in Redis for 5 minutes
// ─────────────────────────────────────────────────────────────────────────────
router.get('/', cacheMiddleware(300), async (req, res) => {
    try {
        const todos = await Todo.find({ user: req.user.userId }).sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            todos
        });
    } catch (error) {
        console.error('Error fetching todos:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching todos'
        });
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST — Create a new todo
// Invalidates cache so the next GET reflects the new data
// ─────────────────────────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
    try {
        const { title, description, image } = req.body;

        if (!title) {
            return res.status(400).json({
                success: false,
                message: 'Title is required'
            });
        }

        const newTodo = new Todo({
            user: req.user.userId,
            title,
            description,
            image: image || null
        });

        const todo = await newTodo.save();

        // Bust the cache for this user
        await invalidateUserTodosCache(req.user.userId);

        res.status(201).json({
            success: true,
            todo
        });
    } catch (error) {
        console.error('Error creating todo:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while creating todo'
        });
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// PUT — Update a todo
// Invalidates cache after successful update
// ─────────────────────────────────────────────────────────────────────────────
router.put('/:id', async (req, res) => {
    try {
        const { title, description, completed, image } = req.body;

        let todo = await Todo.findById(req.params.id);

        if (!todo) {
            return res.status(404).json({
                success: false,
                message: 'Todo not found'
            });
        }

        // Check if user owns the todo
        if (todo.user.toString() !== req.user.userId) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this todo'
            });
        }

        const updateFields = { title, description, completed };
        if (image !== undefined) updateFields.image = image;

        todo = await Todo.findByIdAndUpdate(
            req.params.id,
            { $set: updateFields },
            { new: true }
        );

        // Bust the cache for this user
        await invalidateUserTodosCache(req.user.userId);

        res.status(200).json({
            success: true,
            todo
        });
    } catch (error) {
        console.error('Error updating todo:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while updating todo'
        });
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE — Delete a todo
// Invalidates cache after successful deletion
// ─────────────────────────────────────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
    try {
        const todo = await Todo.findById(req.params.id);

        if (!todo) {
            return res.status(404).json({
                success: false,
                message: 'Todo not found'
            });
        }

        // Check if user owns the todo
        if (todo.user.toString() !== req.user.userId) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this todo'
            });
        }

        await Todo.findByIdAndDelete(req.params.id);

        // Bust the cache for this user
        await invalidateUserTodosCache(req.user.userId);

        res.status(200).json({
            success: true,
            message: 'Todo deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting todo:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while deleting todo'
        });
    }
});

module.exports = router;
