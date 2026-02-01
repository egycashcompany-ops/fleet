const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const carlockSchema = {
    
    car_code: { type: String, require: false},
    status: { type: String, require: false},
    date: { type: Date, require: false},
    driver1_code: { type: String, require: false},
    driver2_code: { type: String, require: false},
    notes: { type: String, require: false},

    added_by: { type: String, require: false},
    added_time: { type: Date, require: false},

}

let CarLock = mongoose.model('CarLock', carlockSchema, 'car_lock');

module.exports = CarLock;