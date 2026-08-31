const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('../database/db');
const upload = require('../middleware/upload');
const { requireAuth, redirectIfAuthed } = require('../middleware/auth');
const { getSettings, updateSettings } = require('../utils/settings');

function deleteUploadedFile(imagePath) {
    if (!imagePath || !imagePath.startsWith('/uploads/')) return; // never delete seeded /images/* assets
    const filename = path.basename(imagePath);
    const fullPath = path.join(upload.uploadDir, filename);
    fs.unlink(fullPath, () => {}); // best-effort, ignore errors
}

// ---------- AUTH ----------

router.get('/login', redirectIfAuthed, (req, res) => {
    res.render('admin/login', { layout: false });
});

router.post('/login', redirectIfAuthed, (req, res) => {
    const { username, password } = req.body;
    const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username || '');

    if (!admin || !bcrypt.compareSync(password || '', admin.password_hash)) {
        req.flash('error', 'Invalid username or password.');
        return res.redirect('/admin/login');
    }

    req.session.adminId = admin.id;
    req.session.adminUsername = admin.username;
    res.redirect('/admin');
});

router.post('/logout', (req, res) => {
    req.session.destroy(() => res.redirect('/admin/login'));
});

// Everything below requires authentication
router.use(requireAuth);

// ---------- DASHBOARD ----------

router.get('/', (req, res) => {
    const counts = {
        enquiries: db.prepare('SELECT COUNT(*) AS c FROM enquiries').get().c,
        newEnquiries: db.prepare("SELECT COUNT(*) AS c FROM enquiries WHERE status = 'new'").get().c,
        safaris: db.prepare('SELECT COUNT(*) AS c FROM safaris').get().c,
        destinations: db.prepare('SELECT COUNT(*) AS c FROM destinations').get().c,
        gallery: db.prepare('SELECT COUNT(*) AS c FROM gallery').get().c,
        services: db.prepare('SELECT COUNT(*) AS c FROM services').get().c
    };
    const recentEnquiries = db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 5').all();
    res.render('admin/dashboard', { active: 'dashboard', counts, recentEnquiries });
});

// ---------- ENQUIRIES ----------

router.get('/enquiries', (req, res) => {
    const statusFilter = req.query.status;
    let enquiries;
    if (statusFilter && ['new', 'read', 'responded'].includes(statusFilter)) {
        enquiries = db.prepare('SELECT * FROM enquiries WHERE status = ? ORDER BY created_at DESC').all(statusFilter);
    } else {
        enquiries = db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC').all();
    }
    res.render('admin/enquiries', { active: 'enquiries', enquiries, statusFilter: statusFilter || 'all' });
});

router.get('/enquiries/:id', (req, res) => {
    const enquiry = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(req.params.id);
    if (!enquiry) {
        req.flash('error', 'Enquiry not found.');
        return res.redirect('/admin/enquiries');
    }
    if (enquiry.status === 'new') {
        db.prepare("UPDATE enquiries SET status = 'read' WHERE id = ?").run(enquiry.id);
        enquiry.status = 'read';
    }
    res.render('admin/enquiry-detail', { active: 'enquiries', enquiry });
});

router.post('/enquiries/:id/status', (req, res) => {
    const { status } = req.body;
    if (['new', 'read', 'responded'].includes(status)) {
        db.prepare('UPDATE enquiries SET status = ? WHERE id = ?').run(status, req.params.id);
        req.flash('success', 'Enquiry status updated.');
    }
    res.redirect(`/admin/enquiries/${req.params.id}`);
});

router.post('/enquiries/:id/delete', (req, res) => {
    db.prepare('DELETE FROM enquiries WHERE id = ?').run(req.params.id);
    req.flash('success', 'Enquiry deleted.');
    res.redirect('/admin/enquiries');
});

// ---------- SERVICES ----------

router.get('/services', (req, res) => {
    const services = db.prepare('SELECT * FROM services ORDER BY sort_order, id').all();
    res.render('admin/services', { active: 'services', services });
});

router.post('/services', (req, res) => {
    const { icon, title, description, sort_order } = req.body;
    if (!title || !description) {
        req.flash('error', 'Title and description are required.');
        return res.redirect('/admin/services');
    }
    db.prepare('INSERT INTO services (icon, title, description, sort_order) VALUES (?, ?, ?, ?)')
        .run(icon || '🌍', title.trim(), description.trim(), parseInt(sort_order, 10) || 0);
    req.flash('success', 'Service added.');
    res.redirect('/admin/services');
});

router.post('/services/:id', (req, res) => {
    const { icon, title, description, sort_order } = req.body;
    db.prepare('UPDATE services SET icon = ?, title = ?, description = ?, sort_order = ? WHERE id = ?')
        .run(icon || '🌍', title.trim(), description.trim(), parseInt(sort_order, 10) || 0, req.params.id);
    req.flash('success', 'Service updated.');
    res.redirect('/admin/services');
});

router.post('/services/:id/delete', (req, res) => {
    db.prepare('DELETE FROM services WHERE id = ?').run(req.params.id);
    req.flash('success', 'Service deleted.');
    res.redirect('/admin/services');
});

// ---------- DESTINATIONS ----------

router.get('/destinations', (req, res) => {
    const destinations = db.prepare('SELECT * FROM destinations ORDER BY sort_order, id').all();
    res.render('admin/destinations', { active: 'destinations', destinations });
});

router.post('/destinations', upload.single('image'), (req, res) => {
    const { title, description, sort_order } = req.body;
    if (!title || !description) {
        req.flash('error', 'Title and description are required.');
        return res.redirect('/admin/destinations');
    }
    const image = req.file ? `/uploads/${req.file.filename}` : null;
    db.prepare('INSERT INTO destinations (title, description, image, sort_order) VALUES (?, ?, ?, ?)')
        .run(title.trim(), description.trim(), image, parseInt(sort_order, 10) || 0);
    req.flash('success', 'Destination added.');
    res.redirect('/admin/destinations');
});

router.post('/destinations/:id', upload.single('image'), (req, res) => {
    const { title, description, sort_order } = req.body;
    const existing = db.prepare('SELECT * FROM destinations WHERE id = ?').get(req.params.id);
    if (!existing) {
        req.flash('error', 'Destination not found.');
        return res.redirect('/admin/destinations');
    }
    let image = existing.image;
    if (req.file) {
        deleteUploadedFile(existing.image);
        image = `/uploads/${req.file.filename}`;
    }
    db.prepare('UPDATE destinations SET title = ?, description = ?, image = ?, sort_order = ? WHERE id = ?')
        .run(title.trim(), description.trim(), image, parseInt(sort_order, 10) || 0, req.params.id);
    req.flash('success', 'Destination updated.');
    res.redirect('/admin/destinations');
});

router.post('/destinations/:id/delete', (req, res) => {
    const existing = db.prepare('SELECT * FROM destinations WHERE id = ?').get(req.params.id);
    if (existing) {
        deleteUploadedFile(existing.image);
        db.prepare('DELETE FROM destinations WHERE id = ?').run(req.params.id);
        req.flash('success', 'Destination deleted.');
    }
    res.redirect('/admin/destinations');
});

// ---------- SAFARIS ----------

router.get('/safaris', (req, res) => {
    const safaris = db.prepare('SELECT * FROM safaris ORDER BY sort_order, id').all();
    res.render('admin/safaris', { active: 'safaris', safaris });
});

router.post('/safaris', upload.single('image'), (req, res) => {
    const { title, location, description, featured, sort_order } = req.body;
    if (!title || !description) {
        req.flash('error', 'Title and description are required.');
        return res.redirect('/admin/safaris');
    }
    const image = req.file ? `/uploads/${req.file.filename}` : null;
    db.prepare('INSERT INTO safaris (title, location, description, image, featured, sort_order) VALUES (?, ?, ?, ?, ?, ?)')
        .run(title.trim(), (location || 'Kenya').trim(), description.trim(), image, featured ? 1 : 0, parseInt(sort_order, 10) || 0);
    req.flash('success', 'Safari added.');
    res.redirect('/admin/safaris');
});

router.post('/safaris/:id', upload.single('image'), (req, res) => {
    const { title, location, description, featured, sort_order } = req.body;
    const existing = db.prepare('SELECT * FROM safaris WHERE id = ?').get(req.params.id);
    if (!existing) {
        req.flash('error', 'Safari not found.');
        return res.redirect('/admin/safaris');
    }
    let image = existing.image;
    if (req.file) {
        deleteUploadedFile(existing.image);
        image = `/uploads/${req.file.filename}`;
    }
    db.prepare('UPDATE safaris SET title = ?, location = ?, description = ?, image = ?, featured = ?, sort_order = ? WHERE id = ?')
        .run(title.trim(), (location || 'Kenya').trim(), description.trim(), image, featured ? 1 : 0, parseInt(sort_order, 10) || 0, req.params.id);
    req.flash('success', 'Safari updated.');
    res.redirect('/admin/safaris');
});

router.post('/safaris/:id/delete', (req, res) => {
    const existing = db.prepare('SELECT * FROM safaris WHERE id = ?').get(req.params.id);
    if (existing) {
        deleteUploadedFile(existing.image);
        db.prepare('DELETE FROM safaris WHERE id = ?').run(req.params.id);
        req.flash('success', 'Safari deleted.');
    }
    res.redirect('/admin/safaris');
});

// ---------- GALLERY ----------

router.get('/gallery', (req, res) => {
    const images = db.prepare('SELECT * FROM gallery ORDER BY sort_order, id').all();
    res.render('admin/gallery', { active: 'gallery', images });
});

router.post('/gallery', upload.single('image'), (req, res) => {
    if (!req.file) {
        req.flash('error', 'Please choose an image to upload.');
        return res.redirect('/admin/gallery');
    }
    const { caption, sort_order } = req.body;
    const image = `/uploads/${req.file.filename}`;
    db.prepare('INSERT INTO gallery (image, caption, sort_order) VALUES (?, ?, ?)')
        .run(image, caption || null, parseInt(sort_order, 10) || 0);
    req.flash('success', 'Image uploaded.');
    res.redirect('/admin/gallery');
});

router.post('/gallery/:id/delete', (req, res) => {
    const existing = db.prepare('SELECT * FROM gallery WHERE id = ?').get(req.params.id);
    if (existing) {
        deleteUploadedFile(existing.image);
        db.prepare('DELETE FROM gallery WHERE id = ?').run(req.params.id);
        req.flash('success', 'Image deleted.');
    }
    res.redirect('/admin/gallery');
});

// ---------- SETTINGS ----------

router.get('/settings', (req, res) => {
    res.render('admin/settings', { active: 'settings', settings: getSettings() });
});

router.post('/settings', (req, res) => {
    const { site_name, tagline, phone, email, whatsapp, address, working_hours } = req.body;
    updateSettings({ site_name, tagline, phone, email, whatsapp, address, working_hours });
    req.flash('success', 'Site settings updated.');
    res.redirect('/admin/settings');
});

// ---------- ACCOUNT (change password) ----------

router.get('/account', (req, res) => {
    res.render('admin/account', { active: 'account' });
});

router.post('/account/password', (req, res) => {
    const { current_password, new_password, confirm_password } = req.body;
    const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(req.session.adminId);

    if (!bcrypt.compareSync(current_password || '', admin.password_hash)) {
        req.flash('error', 'Current password is incorrect.');
        return res.redirect('/admin/account');
    }
    if (!new_password || new_password.length < 8) {
        req.flash('error', 'New password must be at least 8 characters.');
        return res.redirect('/admin/account');
    }
    if (new_password !== confirm_password) {
        req.flash('error', 'New password and confirmation do not match.');
        return res.redirect('/admin/account');
    }

    const hash = bcrypt.hashSync(new_password, 10);
    db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(hash, admin.id);
    req.flash('success', 'Password changed successfully.');
    res.redirect('/admin/account');
});

module.exports = router;
