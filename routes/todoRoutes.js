const express = require('express');
const router = express.Router();
const Todo = require('../models/Todo');
const authMiddleware = require('../middleware/authMiddleware');

// All routes here are protected
router.use(authMiddleware);

// Get all todos for a user
router.get('/', async (req, res) => {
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

// Create a new todo
router.post('/', async (req, res) => {
    try {
        const { title, description } = req.body;

        if (!title) {
            return res.status(400).json({
                success: false,
                message: 'Title is required'
            });
        }

        const newTodo = new Todo({
            user: req.user.userId,
            title,
            description
        });

        const todo = await newTodo.save();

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

// Update a todo
router.put('/:id', async (req, res) => {
    try {
        const { title, description, completed } = req.body;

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

        todo = await Todo.findByIdAndUpdate(
            req.params.id,
            { $set: { title, description, completed } },
            { new: true }
        );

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

// Delete a todo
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
