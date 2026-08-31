const express = require('express');
const router = express.Router();
const db = require('../database/db');

router.get('/', (req, res) => {
    const services = db.prepare('SELECT * FROM services ORDER BY sort_order, id').all();
    const featuredSafaris = db.prepare('SELECT * FROM safaris WHERE featured = 1 ORDER BY sort_order, id LIMIT 3').all();
    res.render('index', {
        page: 'home',
        services,
        featuredSafaris
    });
});

router.get('/safaris', (req, res) => {
    const safaris = db.prepare('SELECT * FROM safaris ORDER BY sort_order, id').all();
    res.render('safaris', { page: 'safaris', safaris });
});

router.get('/destinations', (req, res) => {
    const destinations = db.prepare('SELECT * FROM destinations ORDER BY sort_order, id').all();
    res.render('destinations', { page: 'destinations', destinations });
});

router.get('/gallery', (req, res) => {
    const images = db.prepare('SELECT * FROM gallery ORDER BY sort_order, id').all();
    res.render('gallery', { page: 'gallery', images });
});

router.get('/about', (req, res) => {
    const services = db.prepare('SELECT * FROM services ORDER BY sort_order, id').all();
    res.render('about', { page: 'about', services });
});

router.get('/contact', (req, res) => {
    const services = db.prepare('SELECT * FROM services ORDER BY sort_order, id').all();
    res.render('contact', {
        page: 'contact',
        services,
        formData: {},
        submitted: false
    });
});

router.post('/contact', (req, res) => {
    const { name, email, phone, service, travel_date, message } = req.body;

    const errors = [];
    if (!name || !name.trim()) errors.push('Full name is required.');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('A valid email address is required.');
    if (!message || !message.trim()) errors.push('Please tell us about your travel plans.');

    if (errors.length) {
        const services = db.prepare('SELECT * FROM services ORDER BY sort_order, id').all();
        return res.status(400).render('contact', {
            page: 'contact',
            services,
            formData: req.body,
            submitted: false,
            errors
        });
    }

    db.prepare(`
        INSERT INTO enquiries (name, email, phone, service, travel_date, message)
        VALUES (?, ?, ?, ?, ?, ?)
    `).run(name.trim(), email.trim(), phone ? phone.trim() : null, service || null, travel_date || null, message.trim());

    const services = db.prepare('SELECT * FROM services ORDER BY sort_order, id').all();
    res.render('contact', {
        page: 'contact',
        services,
        formData: {},
        submitted: true
    });
});

module.exports = router;
