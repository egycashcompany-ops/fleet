const { Int32 } = require('mongodb');

const mongoose = require('mongoose');

const atmSchema13 = new mongoose.Schema({
    bank: { type: String, required: false },
    mach_id: { type: String, required: false },
    name: { type: String, required: false },
    area: { type: String, required: false },
    open_time: { type: Date, required: false },
    status: { type: Number, required: false },
    status_txt: { type: String, required: false },
    action_by: { type: String, required: false },
    sender_mail: { type: String, required: false },
    duplication: { type: Number, required: false },
    found: { type: Number, required: false }
});

// Create Mongoose Model
const Event14 = mongoose.model('Event14', atmSchema13, 'atm_mails');

module.exports = Event14;