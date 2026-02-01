const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const atmSchema = {

    bank: { type: String, require: false},
    mach_id: { type: String, require: false},
    name: { type: String, require: false},
    zone: { type: String, require: false},
    area: { type: String, require: false},
    status: { type: Number, require: false},
    deleted: { type: Number, require: false}

}

let Event6 = mongoose.model('Event6', atmSchema, 'atm');

module.exports = Event6