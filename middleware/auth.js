function requireAuth(req, res, next) {
    if (req.session && req.session.adminId) {
        return next();
    }
    req.flash('error', 'Please log in to continue.');
    return res.redirect('/admin/login');
}

function redirectIfAuthed(req, res, next) {
    if (req.session && req.session.adminId) {
        return res.redirect('/admin');
    }
    return next();
}

module.exports = { requireAuth, redirectIfAuthed };
