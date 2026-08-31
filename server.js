require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const flash = require('connect-flash');
const methodOverride = require('method-override');

require('./database/db'); // ensures schema exists
require('./database/seed'); // seeds default admin/content if empty

const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

const upload = require('./middleware/upload');

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
// Serves uploaded images from wherever UPLOADS_DIR resolves to (which may
// be an external mounted disk in production), independent of public/.
app.use('/uploads', express.static(upload.uploadDir));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
    secret: process.env.SESSION_SECRET || 'siali-miles-safaris-dev-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        maxAge: 1000 * 60 * 60 * 8 // 8 hours
    }
}));
app.use(flash());

const { getSettings } = require('./utils/settings');

// Make flash messages, current admin session, and site settings available to all views
app.use((req, res, next) => {
    res.locals.success = req.flash('success');
    res.locals.error = req.flash('error');
    res.locals.currentAdmin = req.session.adminUsername || null;
    res.locals.settings = getSettings();
    next();
});

app.use('/admin', adminRoutes);
app.use('/', publicRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).render('404', { page: '404' });
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err);
    if (err.message && err.message.includes('Only image files')) {
        req.flash('error', err.message);
        return res.redirect('back');
    }
    res.status(500).send('Something went wrong. Please try again.');
});

app.listen(PORT, () => {
    console.log(`Siali Miles Safaris server running at http://localhost:${PORT}`);
});
