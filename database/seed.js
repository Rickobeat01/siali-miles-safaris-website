const bcrypt = require('bcryptjs');
const db = require('./db');

function seed() {
    // --- Default admin account ---
    const adminCount = db.prepare('SELECT COUNT(*) AS c FROM admins').get().c;
    if (adminCount === 0) {
        const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'ChangeMe123!';
        const hash = bcrypt.hashSync(defaultPassword, 10);
        db.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)')
            .run(process.env.DEFAULT_ADMIN_USERNAME || 'admin', hash);
        console.log(`Created default admin user "${process.env.DEFAULT_ADMIN_USERNAME || 'admin'}" — please log in and change the password.`);
    }

    // --- Site settings ---
    const settingsCount = db.prepare('SELECT COUNT(*) AS c FROM settings').get().c;
    if (settingsCount === 0) {
        const defaults = {
            site_name: 'Siali Miles Safaris',
            tagline: 'A Touch of Elegance',
            phone: '+254712707369',
            email: 'milesafaris@gmail.com',
            whatsapp: '254712707369',
            address: 'Kenya',
            working_hours: 'Monday - Saturday, 8:00 AM - 5:00 PM'
        };
        const insert = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
        for (const [key, value] of Object.entries(defaults)) insert.run(key, value);
    }

    // --- Services ---
    if (db.prepare('SELECT COUNT(*) AS c FROM services').get().c === 0) {
        const services = [
            ['🚙', 'Car Hire', 'Reliable and comfortable vehicles for your journeys across Kenya.'],
            ['🦁', 'Tours & Safaris', "Carefully planned wildlife and cultural experiences across Kenya."],
            ['🏕️', 'Hiking & Camping', 'Outdoor adventures for travelers who love nature and exploration.'],
            ['🏨', 'Hotel Reservations', 'Convenient accommodation arrangements for a comfortable stay.'],
            ['✈️', 'Air Ticketing', 'Assistance with air travel arrangements for your journey.'],
            ['🤝', 'Team Building', 'Memorable team experiences designed to encourage connection and collaboration.']
        ];
        const insert = db.prepare('INSERT INTO services (icon, title, description, sort_order) VALUES (?, ?, ?, ?)');
        services.forEach((s, i) => insert.run(s[0], s[1], s[2], i));
    }

    // --- Destinations ---
    if (db.prepare('SELECT COUNT(*) AS c FROM destinations').get().c === 0) {
        const destinations = [
            ['Maasai Mara', "One of Africa's most famous wildlife destinations, known for spectacular game viewing and the Great Migration.", '/images/maasai-mara.jpg'],
            ['Amboseli National Park', 'Famous for its large elephant herds and spectacular views of Mount Kilimanjaro.', '/images/amboseli.jpg'],
            ['Tsavo National Park', "Discover vast wilderness, diverse wildlife and the beautiful landscapes of one of Kenya's largest parks.", '/images/tsavo.jpg'],
            ['Lake Nakuru', 'Enjoy beautiful scenery and discover rhinos, flamingos and other incredible wildlife.', '/images/nakuru.jpg'],
            ['Mount Kenya', 'Experience the majestic beauty of Mount Kenya, with spectacular mountain scenery, hiking opportunities and unforgettable highland adventures.', '/images/mount-kenya.jpg'],
            ['Diani Beach', 'Relax on the beautiful Kenyan coast with white sandy beaches, warm Indian Ocean waters and unforgettable coastal experiences.', '/images/diani.jpg']
        ];
        const insert = db.prepare('INSERT INTO destinations (title, description, image, sort_order) VALUES (?, ?, ?, ?)');
        destinations.forEach((d, i) => insert.run(d[0], d[1], d[2], i));
    }

    // --- Safaris ---
    if (db.prepare('SELECT COUNT(*) AS c FROM safaris').get().c === 0) {
        const safaris = [
            ['Maasai Mara Safari', 'Experience the breathtaking wildlife and landscapes of the Maasai Mara. Enjoy unforgettable game drives and discover one of Kenya\'s most famous safari destinations.', '/images/maasai-mara.jpg', 1],
            ['Amboseli Safari', 'Discover the beauty of Amboseli National Park, famous for its spectacular views of Mount Kilimanjaro and its large herds of elephants.', '/images/amboseli.jpg', 1],
            ['Tsavo Safari', 'Explore the vast wilderness of Tsavo National Park, home to remarkable wildlife, dramatic landscapes and unforgettable safari experiences.', '/images/tsavo.jpg', 1],
            ['Lake Nakuru Safari', "Discover the beauty of Lake Nakuru National Park, known for its stunning landscapes, diverse wildlife and memorable game drives.", '/images/lake-nakuru.jpg', 0],
            ['Custom Safari', 'Have a unique itinerary in mind? Let us create a personalised safari experience based on your preferred destinations, activities, accommodation and travel dates.', '/images/custom-safari.jpg', 0]
        ];
        const insert = db.prepare('INSERT INTO safaris (title, description, image, featured, sort_order) VALUES (?, ?, ?, ?, ?)');
        safaris.forEach((s, i) => insert.run(s[0], s[1], s[2], s[3], i));
    }

    // --- Gallery ---
    if (db.prepare('SELECT COUNT(*) AS c FROM gallery').get().c === 0) {
        const gallery = [
            ['/images/wildlife.jpg', 'Kenya Safari'],
            ['/images/safari-vehicle.jpg', 'Safari Vehicle'],
            ['/images/mara-gallery.jpg', 'Maasai Mara'],
            ['/images/amboseli-gallery.jpg', 'Amboseli National Park'],
            ['/images/tsavo-gallery.jpg', 'Tsavo National Park'],
            ['/images/nakuru-gallery.jpg', 'Lake Nakuru']
        ];
        const insert = db.prepare('INSERT INTO gallery (image, caption, sort_order) VALUES (?, ?, ?)');
        gallery.forEach((g, i) => insert.run(g[0], g[1], i));
    }

    console.log('Database seeded.');
}

seed();

module.exports = seed;
