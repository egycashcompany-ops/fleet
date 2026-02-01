const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const fleet_filterSchema = {

    user: { type: String, require: false},
    taeen_filter: { type: String, require: false}

}

let EventFilter = mongoose.model('EventFilter', fleet_filterSchema, 'fleet_filter');

module.exports = EventFilter